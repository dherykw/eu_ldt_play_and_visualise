// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { FastifyReply, FastifyRequest } from 'fastify';
import {
  getUserPermission,
  extractTokensFromRequest,
  getCookieOptions,
  setAccessTokenCookie,
  clearAccessTokenCookie,
  setAuthCookies,
  clearAuthCookies,
  processAuthCallback,
  performLogout,
} from '../../../src/services/auth-back.service';
import { authProvider } from '../../../src/providers/provider-resolver';
import { Roles } from '../../../src/types/roles.enum';
import {
  ACCESS_TOKEN_MOCK,
  REFRESH_TOKEN_MOCK,
  ID_TOKEN_MOCK,
  TEST_ACCESS_TOKEN,
} from '../../constants';

vi.mock('../../../src/providers/provider-resolver');

describe('auth.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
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
      } as unknown as FastifyReply;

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
      } as unknown as FastifyReply;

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
  });

  describe('clearAccessTokenCookie', () => {
    test('should clear access token cookie without domain', () => {
      const mockReply = {
        clearCookie: vi.fn(),
      } as unknown as FastifyReply;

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
      } as unknown as FastifyReply;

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
  });

  describe('setAuthCookies', () => {
    test('should set all auth cookies with all tokens', () => {
      const mockReply = {
        setCookie: vi.fn(),
      } as unknown as FastifyReply;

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
      } as unknown as FastifyReply;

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
      } as unknown as FastifyReply;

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
      } as unknown as FastifyReply;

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
      } as unknown as FastifyReply;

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
      } as unknown as FastifyReply;

      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await performLogout(ID_TOKEN_MOCK, mockReply);

      expect(authProvider.logout).toHaveBeenCalledWith(ID_TOKEN_MOCK);
      expect(mockReply.clearCookie).toHaveBeenCalledTimes(4);
    });
  });
});
