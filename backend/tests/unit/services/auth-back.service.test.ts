// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { CookieSerializeOptions } from '@fastify/cookie';
import { FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  clearAccessTokenCookie,
  clearAuthCookies,
  extractTokensFromRequest,
  getCookieOptions,
  getUserPermission,
  performLogout,
  processAuthCallback,
  reassembleAccessToken,
  setAccessTokenCookie,
  setAuthCookies,
} from '../../../src/services/auth-back.service';
import { Roles } from '../../../src/types/roles.enum';
import {
  ACCESS_TOKEN_MOCK,
  ID_TOKEN_MOCK,
  REFRESH_TOKEN_MOCK,
  TEST_ACCESS_TOKEN,
} from '../../constants';

type MockReply = FastifyReply & {
  setCookie: (name: string, value: string, options?: CookieSerializeOptions) => FastifyReply;
  clearCookie: (name: string, options?: CookieSerializeOptions) => FastifyReply;
};

vi.mock('../../../src/providers/provider-resolver');

describe('auth.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    delete process.env.ENABLE_INSECURE_COOKIE;
  });

  describe('getUserPermission', () => {
    test('should return false when access token is empty string', async () => {
      try {
        await getUserPermission('');
      } catch (error: any) {
        expect(error.message).toBe(
          'Access token is required for permission check'
        );
      }
    });

    test('should return false when user has no allowed roles', async () => {
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: ['INVALID_ROLE'],
      });

      const result = await getUserPermission(ACCESS_TOKEN_MOCK);
      expect(result).toBe(false);
    });

    test('should return true when user has allowed role ADMIN', async () => {
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: [Roles.ADMIN],
      });

      const result = await getUserPermission(ACCESS_TOKEN_MOCK);
      expect(result).toBe(true);
    });

    test('should return true when user has allowed role TECHNICIAN', async () => {
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: [Roles.TECHNICIAN],
      });

      const result = await getUserPermission(ACCESS_TOKEN_MOCK);
      expect(result).toBe(true);
    });

    test('should return false when authProvider throws error', async () => {
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(
        new Error('Provider error')
      );

      const result = await getUserPermission(ACCESS_TOKEN_MOCK);
      expect(result).toBe(false);
    });
  });

  describe('extractTokensFromRequest', () => {
    test('should extract tokens from cookies', () => {
      const mockRequest = {
        cookies: {
          refresh_token: REFRESH_TOKEN_MOCK,
          id_token: ID_TOKEN_MOCK,
        },
        headers: {},
      } as unknown as FastifyRequest;

      const result = extractTokensFromRequest(mockRequest);

      expect(result).toEqual({
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      });
    });

    test('should extract tokens from authorization header', () => {
      const mockRequest = {
        cookies: {},
        headers: {
          authorization: `Bearer token; refresh_token=${REFRESH_TOKEN_MOCK}; id_token=${ID_TOKEN_MOCK}`,
        },
      } as unknown as FastifyRequest;

      const result = extractTokensFromRequest(mockRequest);

      expect(result).toEqual({
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      });
    });

    test('should prioritize authorization header over cookies', () => {
      const mockRequest = {
        cookies: {
          refresh_token: 'cookie_refresh_token',
          id_token: 'cookie_id_token',
        },
        headers: {
          authorization: `Bearer token; refresh_token=${REFRESH_TOKEN_MOCK}; id_token=${ID_TOKEN_MOCK}`,
        },
      } as unknown as FastifyRequest;

      const result = extractTokensFromRequest(mockRequest);

      expect(result).toEqual({
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      });
    });

    test('should return undefined values when no tokens found', () => {
      const mockRequest = {
        cookies: {},
        headers: {},
      } as unknown as FastifyRequest;

      const result = extractTokensFromRequest(mockRequest);

      expect(result).toEqual({
        refreshToken: undefined,
        idToken: undefined,
      });
    });

    test('should keep cookie values when authorization header has no valid token values', () => {
      const mockRequest = {
        cookies: {
          refresh_token: REFRESH_TOKEN_MOCK,
          id_token: ID_TOKEN_MOCK,
        },
        headers: {
          authorization: 'Bearer token; refresh_token=; id_token=',
        },
      } as unknown as FastifyRequest;

      const result = extractTokensFromRequest(mockRequest);

      expect(result).toEqual({
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      });
    });
  });

  describe('getCookieOptions', () => {
    test('should return cookie options with httpOnly true and no domain', () => {
      const result = getCookieOptions(true, undefined);

      expect(result).toEqual({
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
    });

    test('should return cookie options with httpOnly false and domain', () => {
      const result = getCookieOptions(false, 'example.com');

      expect(result).toEqual({
        path: '/',
        httpOnly: false,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
        domain: 'example.com',
      });
    });

    test('should return secure false when ENABLE_INSECURE_COOKIE is set', () => {
      vi.stubEnv('ENABLE_INSECURE_COOKIE', 'true');

      const result = getCookieOptions(true, undefined);

      expect(result.secure).toBe(false);
    });
  });

  describe('setAccessTokenCookie', () => {
    test('should set access token cookie without domain', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      setAccessTokenCookie(mockReply, TEST_ACCESS_TOKEN, undefined);

      expect(mockReply.setCookie).toHaveBeenCalledTimes(1);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        TEST_ACCESS_TOKEN,
        expect.objectContaining({
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        })
      );
    });

    test('should set access token cookie with domain', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      setAccessTokenCookie(mockReply, TEST_ACCESS_TOKEN, 'example.com');

      expect(mockReply.setCookie).toHaveBeenCalledTimes(2);
      expect(mockReply.setCookie).toHaveBeenNthCalledWith(
        2,
        'access_token',
        TEST_ACCESS_TOKEN,
        expect.objectContaining({
          domain: 'example.com',
        })
      );
    });

    test('should chunk token when it exceeds 3900 bytes', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      const largeToken = 'a'.repeat(4200);
      setAccessTokenCookie(mockReply, largeToken, undefined);

      // Should set: access_token_count + access_token_0 + access_token_1
      expect(mockReply.setCookie).toHaveBeenCalledTimes(3);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token_count',
        '2',
        expect.any(Object)
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token_0',
        largeToken.slice(0, 3900),
        expect.any(Object)
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token_1',
        largeToken.slice(3900),
        expect.any(Object)
      );
    });

    test('should chunk token with domain when it exceeds 3900 bytes', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      const largeToken = 'b'.repeat(4200);
      setAccessTokenCookie(mockReply, largeToken, 'example.com');

      // 3 without domain + 3 with domain = 6
      expect(mockReply.setCookie).toHaveBeenCalledTimes(6);
    });

    test('should not chunk token at exactly 3900 bytes', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      const exactToken = 'c'.repeat(3900);
      setAccessTokenCookie(mockReply, exactToken, undefined);

      expect(mockReply.setCookie).toHaveBeenCalledTimes(1);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        exactToken,
        expect.any(Object)
      );
    });

    test('should create 3 chunks for a very large token', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      const veryLargeToken = 'd'.repeat(8000);
      setAccessTokenCookie(mockReply, veryLargeToken, undefined);

      // access_token_count + access_token_0 + access_token_1 + access_token_2
      expect(mockReply.setCookie).toHaveBeenCalledTimes(4);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token_count',
        '3',
        expect.any(Object)
      );
    });
  });

  describe('clearAccessTokenCookie', () => {
    test('should clear access token cookie without domain', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      clearAccessTokenCookie(mockReply, undefined);

      expect(mockReply.clearCookie).toHaveBeenCalledTimes(1);
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.objectContaining({
          path: '/',
          httpOnly: true,
        })
      );
    });

    test('should clear access token cookie with domain', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      clearAccessTokenCookie(mockReply, 'example.com');

      expect(mockReply.clearCookie).toHaveBeenCalledTimes(2);
      expect(mockReply.clearCookie).toHaveBeenNthCalledWith(
        2,
        'access_token',
        expect.objectContaining({
          domain: 'example.com',
        })
      );
    });

    test('should clear chunked cookies when chunks exist', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      const cookies = {
        access_token_count: '2',
        access_token_0: 'chunk0',
        access_token_1: 'chunk1',
      };

      clearAccessTokenCookie(mockReply, undefined, cookies);

      // access_token + access_token_count + access_token_0 + access_token_1
      expect(mockReply.clearCookie).toHaveBeenCalledTimes(4);
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token_count',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token_0',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token_1',
        expect.any(Object)
      );
    });

    test('should clear chunked cookies with domain when chunks exist', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      const cookies = {
        access_token_count: '3',
        access_token_0: 'chunk0',
        access_token_1: 'chunk1',
        access_token_2: 'chunk2',
      };

      clearAccessTokenCookie(mockReply, 'example.com', cookies);

      // Without domain: access_token + count + 3 chunks = 5
      // With domain: access_token + count + 3 chunks = 5
      // Total = 10
      expect(mockReply.clearCookie).toHaveBeenCalledTimes(10);
    });

    test('should not clear chunks when no cookie count exists', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      clearAccessTokenCookie(mockReply, undefined, {});

      // Only clears the main access_token cookie
      expect(mockReply.clearCookie).toHaveBeenCalledTimes(1);
    });
  });

  describe('setAuthCookies', () => {
    test('should set all auth cookies with all tokens', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      const tokens = {
        accessToken: TEST_ACCESS_TOKEN,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };

      setAuthCookies(mockReply, tokens, 'example.com');

      expect(mockReply.setCookie).toHaveBeenCalledTimes(5);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        TEST_ACCESS_TOKEN,
        expect.any(Object)
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        REFRESH_TOKEN_MOCK,
        expect.any(Object)
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'id_token',
        ID_TOKEN_MOCK,
        expect.any(Object)
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'i18next',
        expect.any(String),
        expect.objectContaining({
          httpOnly: false,
        })
      );
    });

    test('should set only access token and locale when other tokens absent', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as MockReply;

      const tokens = {
        accessToken: TEST_ACCESS_TOKEN,
      };

      setAuthCookies(mockReply, tokens, undefined);

      expect(mockReply.setCookie).toHaveBeenCalledTimes(2);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        TEST_ACCESS_TOKEN,
        expect.any(Object)
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'i18next',
        expect.any(String),
        expect.any(Object)
      );
    });
  });

  describe('clearAuthCookies', () => {
    test('should clear all auth cookies without domain', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      clearAuthCookies(mockReply, undefined);

      expect(mockReply.clearCookie).toHaveBeenCalledTimes(4);
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'refresh_token',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'id_token',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'i18next',
        expect.objectContaining({
          httpOnly: false,
        })
      );
    });

    test('should clear all auth cookies with domain', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      clearAuthCookies(mockReply, 'example.com');

      expect(mockReply.clearCookie).toHaveBeenCalledTimes(5);
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.objectContaining({
          domain: 'example.com',
        })
      );
    });
  });

  describe('processAuthCallback', () => {
    test('should process auth callback successfully with authorized user', async () => {
      const mockTokens = {
        accessToken: TEST_ACCESS_TOKEN,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };

      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: [Roles.ADMIN],
      });

      const result = await processAuthCallback('test_code');

      expect(result).toEqual({
        tokens: mockTokens,
        authorized: true,
      });
      expect(authProvider.exchangeCodeForTokens).toHaveBeenCalledWith(
        'test_code'
      );
    });

    test('should return unauthorized when user has no valid roles', async () => {
      const mockTokens = {
        accessToken: TEST_ACCESS_TOKEN,
        refreshToken: REFRESH_TOKEN_MOCK,
      };

      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: ['INVALID_ROLE'],
      });

      const result = await processAuthCallback('test_code');

      expect(result).toEqual({
        tokens: mockTokens,
        authorized: false,
      });
    });

    test('should return unauthorized when no access token received', async () => {
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue({
        refreshToken: REFRESH_TOKEN_MOCK,
      } as any);

      const result = await processAuthCallback('test_code');

      expect(result).toEqual({
        tokens: {
          refreshToken: REFRESH_TOKEN_MOCK,
        },
        authorized: false,
      });
    });
  });

  describe('performLogout', () => {
    test('should perform logout with reply and clear cookies', async () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await performLogout(ID_TOKEN_MOCK, mockReply, 'example.com');

      expect(authProvider.logout).toHaveBeenCalledWith(ID_TOKEN_MOCK);
      expect(mockReply.clearCookie).toHaveBeenCalled();
    });

    test('should perform logout without reply', async () => {
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await performLogout(ID_TOKEN_MOCK);

      expect(authProvider.logout).toHaveBeenCalledWith(ID_TOKEN_MOCK);
    });

    test('should perform logout without cookie domain', async () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await performLogout(ID_TOKEN_MOCK, mockReply);

      expect(authProvider.logout).toHaveBeenCalledWith(ID_TOKEN_MOCK);
      expect(mockReply.clearCookie).toHaveBeenCalledTimes(4);
    });

    test('should clear chunked cookies during logout', async () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as MockReply;

      const cookies = {
        access_token_count: '2',
        access_token_0: 'chunk0',
        access_token_1: 'chunk1',
      };

      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await performLogout(ID_TOKEN_MOCK, mockReply, undefined, cookies);

      expect(authProvider.logout).toHaveBeenCalledWith(ID_TOKEN_MOCK);
      // access_token + count + 2 chunks + refresh_token + id_token + i18next = 7
      expect(mockReply.clearCookie).toHaveBeenCalledTimes(7);
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token_count',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token_0',
        expect.any(Object)
      );
      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        'access_token_1',
        expect.any(Object)
      );
    });
  });

  describe('reassembleAccessToken', () => {
    test('should return access_token if it exists directly', () => {
      const cookies = { access_token: TEST_ACCESS_TOKEN };
      expect(reassembleAccessToken(cookies)).toBe(TEST_ACCESS_TOKEN);
    });

    test('should return undefined when no token and no chunks exist', () => {
      expect(reassembleAccessToken({})).toBeUndefined();
    });

    test('should reassemble token from 2 chunks', () => {
      const part0 = 'a'.repeat(3900);
      const part1 = 'b'.repeat(300);
      const cookies = {
        access_token_count: '2',
        access_token_0: part0,
        access_token_1: part1,
      };

      expect(reassembleAccessToken(cookies)).toBe(part0 + part1);
    });

    test('should reassemble token from 3 chunks', () => {
      const part0 = 'x'.repeat(3900);
      const part1 = 'y'.repeat(3900);
      const part2 = 'z'.repeat(200);
      const cookies = {
        access_token_count: '3',
        access_token_0: part0,
        access_token_1: part1,
        access_token_2: part2,
      };

      expect(reassembleAccessToken(cookies)).toBe(part0 + part1 + part2);
    });

    test('should return undefined if a chunk is missing', () => {
      const cookies = {
        access_token_count: '2',
        access_token_0: 'chunk0',
        // access_token_1 is missing
      };

      expect(reassembleAccessToken(cookies)).toBeUndefined();
    });

    test('should return undefined if count is not a valid number', () => {
      const cookies = {
        access_token_count: 'abc',
      };

      expect(reassembleAccessToken(cookies)).toBeUndefined();
    });

    test('should return undefined if count is zero', () => {
      const cookies = {
        access_token_count: '0',
      };

      expect(reassembleAccessToken(cookies)).toBeUndefined();
    });

    test('should return undefined if count is negative', () => {
      const cookies = {
        access_token_count: '-1',
      };

      expect(reassembleAccessToken(cookies)).toBeUndefined();
    });

    test('should return undefined if count exceeds maximum of 20', () => {
      const cookies = {
        access_token_count: '21',
      };

      expect(reassembleAccessToken(cookies)).toBeUndefined();
    });

    test('should prefer direct access_token over chunks', () => {
      const cookies = {
        access_token: TEST_ACCESS_TOKEN,
        access_token_count: '2',
        access_token_0: 'chunk0',
        access_token_1: 'chunk1',
      };

      expect(reassembleAccessToken(cookies)).toBe(TEST_ACCESS_TOKEN);
    });
  });
});
