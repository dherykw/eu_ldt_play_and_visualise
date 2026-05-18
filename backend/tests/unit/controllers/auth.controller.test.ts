// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Anthony Leon
 */
import { CookieSerializeOptions } from '@fastify/cookie';
import { FastifyBaseLogger, FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
    callback,
    getLoginUrl,
    getUser,
    logout,
    refreshToken,
} from '../../../src/controllers/auth.controller';
import { authProvider } from '../../../src/providers/provider-resolver';
import * as authService from '../../../src/services/auth-back.service';
import { Roles } from '../../../src/types/roles.enum';
import {
    ACCESS_TOKEN_MOCK,
    ID_TOKEN_MOCK,
    INVALID_TOKEN_MOCK,
    REFRESH_TOKEN_MOCK,
} from '../../constants';

interface CustomFastifyRequest extends FastifyRequest {
  cookies: { [key: string]: string };
  log: FastifyBaseLogger;
}

interface CustomFastifyReply extends FastifyReply {
  setCookie: (
    name: string,
    value: string,
    options?: CookieSerializeOptions
  ) => this;
  clearCookie: (name: string, options?: CookieSerializeOptions) => this;
}

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
    getLoginUrl: vi.fn(),
    exchangeCodeForTokens: vi.fn(),
    refreshToken: vi.fn(),
    logout: vi.fn(),
  },
}));

describe('Auth Controller', () => {
  let mockRequest: Partial<CustomFastifyRequest>;
  let mockReply: Partial<CustomFastifyReply>;

  beforeEach(() => {
    vi.clearAllMocks();

    mockReply = {
      code: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      redirect: vi.fn().mockReturnThis(),
      setCookie: vi.fn().mockReturnThis(),
      clearCookie: vi.fn().mockReturnThis(),
      status: vi.fn().mockReturnThis(),
    };

    mockRequest = {
      cookies: {},
      query: {},
      log: {
        error: vi.fn(),
        warn: vi.fn(),
        info: vi.fn(),
        debug: vi.fn(),
        trace: vi.fn(),
        fatal: vi.fn(),
        child: vi.fn(),
        level: 'info',
        silent: vi.fn(),
        msgPrefix: '',
      } as FastifyBaseLogger,
      raw: {
        context: {
          file: '',
          function: '',
          errorMessage: '',
        },
      } as any,
    };

    vi.stubEnv('FRONTEND_URL', 'http://localhost:3000');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('getUser', () => {
    test('should return user info when valid access token is provided', async () => {
      const mockUserInfo = {
        sub: 'user123',
        email: 'test@example.com',
        email_verified: true,
      };
      const mockRoles = [Roles.USER];

      mockRequest.cookies = { access_token: ACCESS_TOKEN_MOCK };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: mockUserInfo,
        roles: mockRoles,
      });

      await getUser(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        ...mockUserInfo,
        roles: mockRoles,
      });
    });

    test('should return 401 when access token is missing', async () => {
      mockRequest.cookies = {};

      await getUser(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Access token is missing or expired',
      });
    });

    test('should return 401 when authProvider throws "Failed to fetch user info" error', async () => {
      mockRequest.cookies = { access_token: INVALID_TOKEN_MOCK };
      const error = new Error('Failed to fetch user info');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await getUser(
        mockRequest as unknown as CustomFastifyRequest,
        mockReply as unknown as CustomFastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Failed to fetch user info',
      });
    });

    test('should return 500 when authProvider throws error', async () => {
      mockRequest.cookies = { access_token: INVALID_TOKEN_MOCK };
      const error = new Error('Provider error');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await getUser(
        mockRequest as unknown as CustomFastifyRequest,
        mockReply as unknown as CustomFastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'An unexpected error occurred while retrieving user info',
      });
    });
  });

  describe('getLoginUrl', () => {
    test('should redirect to login URL on success', async () => {
      const mockLoginUrl = 'https://auth.provider.com/login';
      vi.mocked(authProvider.getLoginUrl).mockResolvedValue(mockLoginUrl);

      await getLoginUrl(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.redirect).toHaveBeenCalledWith(mockLoginUrl);
    });

    test('should return 500 when authProvider throws error', async () => {
      const error = new Error('Login URL error');
      vi.mocked(authProvider.getLoginUrl).mockRejectedValue(error);

      await getLoginUrl(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Failed to generate login URL',
      });
    });
  });

  describe('callback', () => {
    test('should redirect to frontend and set cookies when user has valid permissions', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      const accessTokenCalls = (mockReply.setCookie as any).mock.calls.filter(
        (call: any) => call[0] === 'access_token'
      );
      expect(accessTokenCalls).toHaveLength(1);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000/?auth=success');
    });

    test('should logout and redirect to 403 when user has insufficient permissions', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = ['InvalidRole'];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('id_token');
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/403'
      );
    });

    test('should redirect to 403 when user has no roles', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles: string[] = [];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('id_token');
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/403'
      );
    });

    test('should redirect to 403 when getUserInfo throws error', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(
        new Error('User info error')
      );
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('id_token');
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/403'
      );
    });

    test('should return 400 when authorization code is missing', async () => {
      mockRequest.query = {};

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Missing authorization code',
      });
    });

    test('should return 400 when exchangeCodeForTokens throws "code not valid" error', async () => {
      mockRequest.query = { code: 'invalid_auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockRejectedValue(
        new Error('Authorization code not valid')
      );

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Missing authorization code',
      });
    });

    test('should return 500 when exchangeCodeForTokens throws error', async () => {
      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockRejectedValue(
        new Error('Exchange error')
      );

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Invalid auth configuration',
      });
    });

    test('should log error and redirect to 403 when logout throws error after unauthorized user', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = ['InvalidRole'];
      const error = new Error('Logout error after unauthorized user');

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });
      vi.mocked(authProvider.logout).mockRejectedValue(error);

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockRequest.log?.error).toHaveBeenCalledWith(
        'Error during logout after unauthorized user:',
        error
      );
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/403'
      );
    });

    test('should redirect to /auth/login-url when setCookie throws error', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });
      vi.mocked(mockReply as CustomFastifyReply).setCookie.mockImplementation(
        () => {
          throw new Error('setCookie error');
        }
      );
      vi.mocked(authProvider.getLoginUrl).mockResolvedValue(
        'http://localhost:3000/api/auth/login-url'
      );

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockRequest.log?.error).toHaveBeenCalledWith(
        'Error setting cookies: ',
        expect.any(Error)
      );
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/api/auth/login-url'
      );
    });

    test('should throw TypeError when FRONTEND_URL is not defined', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];

      vi.stubEnv('FRONTEND_URL', undefined);

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await expect(
        callback(
          mockRequest as unknown as FastifyRequest,
          mockReply as unknown as FastifyReply
        )
      ).rejects.toThrow(TypeError);
    });

    test('should handle valid Admin role', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.ADMIN];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'admin123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000/?auth=success');
      expect(authProvider.logout).not.toHaveBeenCalled();
    });

    test('should handle valid Technician role', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.TECHNICIAN];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'tech123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000/?auth=success');
      expect(authProvider.logout).not.toHaveBeenCalled();
    });

    test('should set cookies with domain when COOKIE_DOMAIN is defined', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];
      const testCookieDomain = 'test.com';

      vi.stubEnv('COOKIE_DOMAIN', testCookieDomain);

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        domain: testCookieDomain,
        priority: 'high',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          domain: testCookieDomain,
          priority: 'high',
        }
      );
      const accessTokenCalls = (mockReply.setCookie as any).mock.calls.filter(
        (call: any) => call[0] === 'access_token'
      );
      expect(accessTokenCalls).toHaveLength(2);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          domain: testCookieDomain,
          priority: 'high',
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000/?auth=success');
    });

    test('should not set cookies with domain when COOKIE_DOMAIN is an empty string', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];

      vi.stubEnv('COOKIE_DOMAIN', ''); // Set to empty string

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000/?auth=success');
    });

    test('should set insecure cookies when ENABLE_INSECURE_COOKIE is defined', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];

      vi.stubEnv('ENABLE_INSECURE_COOKIE', 'true');

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh_token',
        {
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000/?auth=success');
    });

    test('should set secure cookies when ENABLE_INSECURE_COOKIE is not defined', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];

      vi.stubEnv('ENABLE_INSECURE_COOKIE', undefined);

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000/?auth=success');
    });

    test('should return 403 and log error when getUserPermission throws an error due to missing access token', async () => {
      const mockTokens = {
        accessToken: '',
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };
      const mockError = new Error(
        'Access token is required for permission check'
      );

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockRequest.log?.error).not.toHaveBeenCalledWith(
        'Error validating user permissions: ',
        mockError
      );
      expect(authProvider.logout).toHaveBeenCalledWith(ID_TOKEN_MOCK);
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/403'
      );
    });

    test('should set i18next cookie with correct locale and options based on access token', async () => {
      const testLocale = 'es';
      const mockAccessTokenWithLocale = `header.${Buffer.from(
        JSON.stringify({ locale: testLocale })
      ).toString('base64')}.signature`;

      const mockTokens = {
        accessToken: mockAccessTokenWithLocale,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };
      const mockRoles = [Roles.TECHNICIAN];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith('i18next', 'es-ES', {
        path: '/',
        httpOnly: false,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
    });

    test('should set i18next cookie with default locales when locale does not exist', async () => {
      const testLocale = 'pt';
      const mockAccessTokenWithLocale = `header.${Buffer.from(
        JSON.stringify({ locale: testLocale })
      ).toString('base64')}.signature`;

      const mockTokens = {
        accessToken: mockAccessTokenWithLocale,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };
      const mockRoles = [Roles.TECHNICIAN];

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith('i18next', 'en-GB', {
        path: '/',
        httpOnly: false,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
    });

    test('should log error and redirect to 403 when logout throws error after unauthorized user', async () => {
      const mockTokens = {
        accessToken: '',
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.logout).mockRejectedValue(
        new Error('Logout error')
      );

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockRequest.log?.error).toHaveBeenCalledWith(
        'Error during logout after unauthorized user:',
        expect.any(Error)
      );
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/403'
      );
    });

    test('should call getLoginUrl when getUserPermission throws an error', async () => {
      const mockTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };
      const mockError = new Error('Permission check failed');
      const mockLoginUrl = 'https://auth.provider.com/login';

      const getUserPermissionSpy = vi
        .spyOn(authService, 'getUserPermission')
        .mockRejectedValueOnce(mockError);

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getLoginUrl).mockResolvedValue(mockLoginUrl);

      await callback(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.getLoginUrl).toHaveBeenCalled();
      expect(mockReply.redirect).toHaveBeenCalledWith(mockLoginUrl);

      getUserPermissionSpy.mockRestore();
    });
  });

  describe('refreshToken', () => {
    test('should refresh tokens and set new cookies on success', async () => {
      const mockNewTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };

      mockRequest.cookies = { refresh_token: 'old_refresh_token' };
      vi.mocked(authProvider.refreshToken).mockResolvedValue(mockNewTokens);

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        ACCESS_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      const accessTokenCalls = (mockReply.setCookie as any).mock.calls.filter(
        (call: any) => call[0] === 'access_token'
      );
      expect(accessTokenCalls).toHaveLength(1);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        REFRESH_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'id_token',
        ID_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 300000,
        refresh_token: REFRESH_TOKEN_MOCK,
        id_token: ID_TOKEN_MOCK,
      });
    });

    test('should refresh tokens and set new cookies with domain when COOKIE_DOMAIN is defined', async () => {
      const mockNewTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };
      const testCookieDomain = 'test.com';

      vi.stubEnv('COOKIE_DOMAIN', testCookieDomain);

      mockRequest.cookies = { refresh_token: 'old_refresh_token' };
      vi.mocked(authProvider.refreshToken).mockResolvedValue(mockNewTokens);

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        ACCESS_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        ACCESS_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          domain: testCookieDomain,
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        REFRESH_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          domain: testCookieDomain,
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'id_token',
        ID_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          domain: testCookieDomain,
          priority: 'high',
        }
      );
      const accessTokenCalls = (mockReply.setCookie as any).mock.calls.filter(
        (call: any) => call[0] === 'access_token'
      );
      expect(accessTokenCalls).toHaveLength(2);
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 300000,
        refresh_token: REFRESH_TOKEN_MOCK,
        id_token: ID_TOKEN_MOCK,
      });
    });

    test('should return 401 when refresh token is missing', async () => {
      mockRequest.cookies = {};

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.status).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Refresh token is missing',
      });
    });

    test('should return 401 when authProvider throws error', async () => {
      mockRequest.cookies = { refresh_token: 'invalid_refresh_token' };
      vi.mocked(authProvider.refreshToken).mockRejectedValue(
        new Error('Refresh error')
      );

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.status).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Failed to refresh token',
      });
    });

    test('should set insecure cookies when ENABLE_INSECURE_COOKIE is defined', async () => {
      const mockNewTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };

      vi.stubEnv('ENABLE_INSECURE_COOKIE', 'true');

      mockRequest.cookies = { refresh_token: 'old_refresh_token' };
      vi.mocked(authProvider.refreshToken).mockResolvedValue(mockNewTokens);

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        ACCESS_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        REFRESH_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'id_token',
        ID_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 300000,
        refresh_token: REFRESH_TOKEN_MOCK,
        id_token: ID_TOKEN_MOCK,
      });
    });

    test('should set secure cookies when ENABLE_INSECURE_COOKIE is not defined', async () => {
      const mockNewTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };

      vi.stubEnv('ENABLE_INSECURE_COOKIE', undefined);

      mockRequest.cookies = { refresh_token: 'old_refresh_token' };
      vi.mocked(authProvider.refreshToken).mockResolvedValue(mockNewTokens);

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        ACCESS_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        REFRESH_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'id_token',
        ID_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          priority: 'high',
        }
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 300000,
        refresh_token: REFRESH_TOKEN_MOCK,
        id_token: ID_TOKEN_MOCK,
      });
    });

    test('should send undefined for refresh_token and id_token when they are not returned', async () => {
      const mockNewTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: undefined,
        idToken: undefined,
      };

      mockRequest.cookies = { refresh_token: 'old_refresh_token' };
      vi.mocked(authProvider.refreshToken).mockResolvedValue(mockNewTokens);

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 300000,
        refresh_token: undefined,
        id_token: undefined,
      });
    });

    test('should extract refresh_token from Authorization header when present', async () => {
      const mockNewTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };

      mockRequest.cookies = {};
      mockRequest.headers = {
        authorization: `refresh_token=${REFRESH_TOKEN_MOCK}; id_token=test_id`,
      };
      vi.mocked(authProvider.refreshToken).mockResolvedValue(mockNewTokens);

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.refreshToken).toHaveBeenCalledWith(
        REFRESH_TOKEN_MOCK
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 300000,
        refresh_token: REFRESH_TOKEN_MOCK,
        id_token: ID_TOKEN_MOCK,
      });
    });

    test('should prefer refresh_token from Authorization header over cookies', async () => {
      const mockNewTokens = {
        accessToken: ACCESS_TOKEN_MOCK,
        refreshToken: REFRESH_TOKEN_MOCK,
        idToken: ID_TOKEN_MOCK,
      };
      const headerRefreshToken = 'header_refresh_token';

      mockRequest.cookies = { refresh_token: 'cookie_refresh_token' };
      mockRequest.headers = {
        authorization: `refresh_token=${headerRefreshToken}; id_token=test_id`,
      };
      vi.mocked(authProvider.refreshToken).mockResolvedValue(mockNewTokens);

      await refreshToken(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.refreshToken).toHaveBeenCalledWith(
        headerRefreshToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
    });
  });

  describe('logout', () => {
    test('should logout successfully and clear cookies', async () => {
      mockRequest.cookies = { id_token: 'valid_id_token' };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('valid_id_token');
      expect(mockReply.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      const accessTokenCalls = (mockReply.clearCookie as any).mock.calls.filter(
        (call: any) => call[0] === 'access_token'
      );
      expect(accessTokenCalls).toHaveLength(1);
      expect(mockReply.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    test('should clear cookies with domain when COOKIE_DOMAIN is defined', async () => {
      const testCookieDomain = 'test.com';
      vi.stubEnv('COOKIE_DOMAIN', testCookieDomain);

      mockRequest.cookies = { id_token: 'valid_id_token' };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('valid_id_token');
      expect(mockReply.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        domain: testCookieDomain,
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        domain: testCookieDomain,
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        domain: testCookieDomain,
        priority: 'high',
      });
      const accessTokenCalls = (mockReply.clearCookie as any).mock.calls.filter(
        (call: any) => call[0] === 'access_token'
      );
      expect(accessTokenCalls).toHaveLength(2);
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    test('should clear cookies without domain when COOKIE_DOMAIN is an empty string', async () => {
      vi.stubEnv('COOKIE_DOMAIN', '');

      mockRequest.cookies = { id_token: 'valid_id_token' };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('valid_id_token');
      expect(mockReply.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    test('should clear insecure cookies when ENABLE_INSECURE_COOKIE is defined', async () => {
      vi.stubEnv('ENABLE_INSECURE_COOKIE', 'true');

      mockRequest.cookies = { id_token: 'valid_id_token' };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('valid_id_token');
      expect(mockReply.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('id_token', {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    test('should clear secure cookies when ENABLE_INSECURE_COOKIE is not defined', async () => {
      vi.stubEnv('ENABLE_INSECURE_COOKIE', undefined);

      mockRequest.cookies = { id_token: 'valid_id_token' };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith('valid_id_token');
      expect(mockReply.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        priority: 'high',
      });
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    test('should return 401 when ID token is missing', async () => {
      mockRequest.cookies = {};

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.status).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'ID token is missing, cannot log out',
      });
    });

    test('should return 500 when authProvider throws error', async () => {
      mockRequest.cookies = { id_token: 'invalid_id_token' };
      vi.mocked(authProvider.logout).mockRejectedValue(
        new Error('Logout error')
      );

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'An unexpected error occurred while logging out',
      });
    });

    test('should return 401 when authProvider throws "Failed to logout" error', async () => {
      mockRequest.cookies = { id_token: 'invalid_id_token' };
      vi.mocked(authProvider.logout).mockRejectedValue(
        new Error('Failed to logout')
      );

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Failed to logout',
      });
    });

    test('should extract id_token from Authorization header when present', async () => {
      mockRequest.cookies = {};
      mockRequest.headers = {
        authorization: `refresh_token=test_refresh; id_token=${ID_TOKEN_MOCK}`,
      };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith(ID_TOKEN_MOCK);
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    test('should prefer id_token from Authorization header over cookies', async () => {
      const headerIdToken = 'header_id_token';

      mockRequest.cookies = { id_token: 'cookie_id_token' };
      mockRequest.headers = {
        authorization: `refresh_token=test_refresh; id_token=${headerIdToken}`,
      };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(
        mockRequest as unknown as FastifyRequest,
        mockReply as unknown as FastifyReply
      );

      expect(authProvider.logout).toHaveBeenCalledWith(headerIdToken);
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });
  });
});
