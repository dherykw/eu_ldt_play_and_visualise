import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  callback,
  getLoginUrl,
  getUser,
  logout,
  refreshToken,
} from '../../../src/controllers/auth.controller';
import { authProvider } from '../../../src/providers/provider-resolver';
import { Roles } from '../../../src/types/roles.enum';
import {
  ACCESS_TOKEN_MOCK,
  ID_TOKEN_MOCK,
  INVALID_TOKEN_MOCK,
  REFRESH_TOKEN_MOCK,
} from '../../constants';

// Define custom interfaces to extend FastifyRequest and FastifyReply with cookie properties
interface CustomFastifyRequest extends FastifyRequest {
  cookies: { [key: string]: string };
}

interface CustomFastifyReply extends FastifyReply {
  setCookie: (
    name: string,
    value: string,
    options?: Record<string, unknown>
  ) => CustomFastifyReply;
  clearCookie: (
    name: string,
    options?: Record<string, unknown>
  ) => CustomFastifyReply;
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
      } as any,
    };

    vi.stubEnv('FRONTEND_URL', 'http://localhost:3000');
  });
  afterEach(() => {
    delete process.env.COOKIE_DOMAIN;
    delete process.env.ENABLE_INSECURE_COOKIE;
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

      await getUser(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.code).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        ...mockUserInfo,
        roles: mockRoles,
      });
    });

    test('should return 401 when access token is missing', async () => {
      mockRequest.cookies = {};

      await getUser(mockRequest as FastifyRequest, mockReply as FastifyReply);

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
        mockRequest as CustomFastifyRequest,
        mockReply as CustomFastifyReply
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
        mockRequest as CustomFastifyRequest,
        mockReply as CustomFastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred while retrieving user info',
        detail: 'Provider error',
      });
    });
  });

  describe('getLoginUrl', () => {
    test('should redirect to login URL on success', async () => {
      const mockLoginUrl = 'https://auth.provider.com/login';
      vi.mocked(authProvider.getLoginUrl).mockResolvedValue(mockLoginUrl);

      await getLoginUrl(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockReply.redirect).toHaveBeenCalledWith(mockLoginUrl);
    });

    test('should return 500 when authProvider throws error', async () => {
      const error = new Error('Login URL error');
      vi.mocked(authProvider.getLoginUrl).mockRejectedValue(error);

      await getLoginUrl(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockReply.code).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Failed to generate login URL',
        detail: 'Login URL error',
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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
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
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000');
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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(authProvider.logout).toHaveBeenCalledWith('id_token');
      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/403'
      );
    });

    test('should return 400 when authorization code is missing', async () => {
      mockRequest.query = {};

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.code).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Missing authorization code',
      });
    });

    test('should redirect to /auth/login-url when exchangeCodeForTokens throws error', async () => {
      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockRejectedValue(
        new Error('Exchange error')
      );
      vi.mocked(authProvider.getLoginUrl).mockResolvedValue(
        'http://localhost:3000/api/auth/login-url'
      );

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.redirect).toHaveBeenCalledWith(
        'http://localhost:3000/api/auth/login-url'
      );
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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000');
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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000');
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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        domain: testCookieDomain,
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          domain: testCookieDomain,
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
          domain: testCookieDomain,
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000');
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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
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
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000');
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

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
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
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000');
    });

    test('should set secure cookies when ENABLE_INSECURE_COOKIE is not defined', async () => {
      const mockTokens = {
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
      };
      const mockRoles = [Roles.USER];

      delete process.env.ENABLE_INSECURE_COOKIE;

      mockRequest.query = { code: 'auth_code' };
      vi.mocked(authProvider.exchangeCodeForTokens).mockResolvedValue(
        mockTokens
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user123' },
        roles: mockRoles,
      });

      await callback(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.setCookie).toHaveBeenCalledWith('id_token', 'id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'access_token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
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
        }
      );
      expect(mockReply.redirect).toHaveBeenCalledWith('http://localhost:3000');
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
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockReply.setCookie).toHaveBeenCalledWith(
        'access_token',
        ACCESS_TOKEN_MOCK,
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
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
        }
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Token refreshed',
      });
    });

    test('should return 401 when refresh token is missing', async () => {
      mockRequest.cookies = {};

      await refreshToken(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockReply.status).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'No refresh token found',
      });
    });

    test('should return 401 when authProvider throws error', async () => {
      mockRequest.cookies = { refresh_token: 'invalid_refresh_token' };
      vi.mocked(authProvider.refreshToken).mockRejectedValue(
        new Error('Refresh error')
      );

      await refreshToken(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockReply.status).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Failed to refresh token',
        detail: 'Refresh error',
      });
    });
  });

  describe('logout', () => {
    test('should logout successfully and clear cookies', async () => {
      mockRequest.cookies = { id_token: 'valid_id_token' };
      vi.mocked(authProvider.logout).mockResolvedValue(undefined);

      await logout(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(authProvider.logout).toHaveBeenCalledWith('valid_id_token');
      expect(mockReply.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
      expect(mockReply.clearCookie).toHaveBeenCalledWith('id_token', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    test('should return 401 when ID token is missing', async () => {
      mockRequest.cookies = {};

      await logout(mockRequest as FastifyRequest, mockReply as FastifyReply);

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

      await logout(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.code).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred while logging out',
        detail: 'Logout error',
      });
    });

    test('should return 401 when authProvider throws "Failed to logout" error', async () => {
      mockRequest.cookies = { id_token: 'invalid_id_token' };
      vi.mocked(authProvider.logout).mockRejectedValue(
        new Error('Failed to logout')
      );

      await logout(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockReply.code).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Failed to logout',
        detail: 'Failed to logout',
      });
    });
  });
});
