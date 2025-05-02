import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  callback,
  getLoginUrl,
  getUser,
  logout,
} from '../../../src/controllers/auth.controller';
import { User } from '../../../src/types/user.model';
import { MOCK_USER } from '../../user-data.mock';

// snyk-code-ignore-next-line hardcoded
const INVALID_TOKEN_MOCK = 'invalid-token';
// snyk-code-ignore-next-line hardcoded
const ACCESS_TOKEN_MOCK = 'token';
// snyk-code-ignore-next-line hardcoded
const ACCES_TOKEN_TEST_MOCK = 'test-access-token';

const log = {
  info: vi.fn(),
  child: vi.fn().mockReturnThis(),
  level: 'info',
  fatal: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
  trace: vi.fn(),
  silent: vi.fn().mockReturnValue(false),
};

const mockReply = (): Partial<FastifyReply> => {
  return {
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
    setCookie: vi.fn(),
    redirect: vi.fn(),
    clearCookie: vi.fn(),
  };
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AuthController', () => {
  describe('getUser', () => {
    const mockRequest = (token?: string): Partial<FastifyRequest> => {
      return {
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
        log,
      };
    };

    const mockServer = (user?: User): Partial<FastifyInstance> => {
      return {
        oauth2: {
          userinfo: user
            ? vi.fn().mockResolvedValue(user)
            : vi.fn().mockRejectedValue(new Error('Failed')),
        },
      };
    };

    test('should return Unauthorized if no token is provided', async () => {
      const request = mockRequest();
      const reply = mockReply();
      const server = mockServer();

      await getUser(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(401);
      expect(reply.send).toHaveBeenCalledWith({ error: 'Unauthorized' });
    });

    test('should return Unauthorized if token is not valid', async () => {
      const request = mockRequest(INVALID_TOKEN_MOCK);
      const reply = mockReply();
      const server = mockServer();

      const a = await getUser(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(401);
      expect(reply.send).toHaveBeenCalledWith({ error: 'Unauthorized' });
    });

    test('should return user data when valid token is provided', async () => {
      const request = mockRequest('valid-token');
      const reply = mockReply();
      const server = mockServer(MOCK_USER);

      await getUser(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(200);
      expect(reply.send).toHaveBeenCalledWith(MOCK_USER);
    });
  });

  describe('getLoginUrl', () => {
    const loginUrl = 'http://test/login';

    const mockRequest = (): Partial<FastifyRequest> => {
      return {
        log,
      };
    };

    const mockServer = (uri?: string): Partial<FastifyInstance> => {
      return {
        oauth2: {
          generateAuthorizationUri: uri
            ? vi.fn().mockResolvedValue(uri)
            : vi.fn().mockRejectedValue(new Error('Failed')),
        },
      };
    };

    test('should return login url', async () => {
      const request = mockRequest();
      const reply = mockReply();
      const server = mockServer(loginUrl);

      await getLoginUrl(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(200);
      expect(reply.send).toHaveBeenCalledWith(loginUrl);
    });

    test('should return Authentication failed if any error occurred', async () => {
      const request = mockRequest();
      const reply = mockReply();
      const server = mockServer();

      await getLoginUrl(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );
      expect(reply.status).toHaveBeenCalledWith(500);
      expect(reply.send).toHaveBeenCalledWith({
        error: 'Authentication failed',
      });
    });
  });

  describe('callback', () => {
    const mockRequest = (query?: { code: string }): Partial<FastifyRequest> => {
      return {
        query,
        log,
      };
    };

    const mockServer = (access_token?: {
      token: { access_token: string; id_token?: string };
    }): Partial<FastifyInstance> => {
      return {
        oauth2: {
          getAccessTokenFromAuthorizationCodeFlow: access_token
            ? vi.fn().mockResolvedValue(access_token)
            : vi.fn().mockRejectedValue(new Error('Failed')),
        },
      };
    };

    test('should set cookie and redirect if code is valid but id_token is not present', async () => {
      // snyk-code-ignore-next-line hardcoded
      const tokenResponse = { token: { access_token: ACCES_TOKEN_TEST_MOCK } };

      const request = mockRequest({ code: 'test-code' });
      const reply = mockReply();
      const server = mockServer(tokenResponse);

      await callback(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'test-access-token',
        expect.objectContaining({
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
        })
      );
    });

    test('should set cookie and redirect if code is valid with id_token present', async () => {
      const tokenResponse = {
        // snyk-code-ignore-next-line hardcoded
        token: { access_token: 'test-access-token', id_token: 'test-id-token' },
      };

      const request = mockRequest({ code: 'test-code' });
      const reply = mockReply();
      const server = mockServer(tokenResponse);

      await callback(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.setCookie).toHaveBeenCalledWith(
        'access_token',
        'test-access-token',
        expect.objectContaining({
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
        })
      );

      expect(reply.setCookie).toHaveBeenCalledWith(
        'id_token',
        'test-id-token',
        expect.objectContaining({
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
        })
      );
    });

    test('should handle errors during token exchange', async () => {
      const request = mockRequest({ code: 'test-code' });
      const reply = mockReply();
      const server = mockServer();

      await callback(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(500);
      expect(reply.send).toHaveBeenCalledWith({
        error: 'Authentication failed',
      });
    });

    test('should return 400 if no code is provided', async () => {
      const request = mockRequest({ code: undefined });
      const reply = mockReply();
      const server = mockServer();

      await callback(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(400);
      expect(reply.send).toHaveBeenCalledWith({
        error: 'No code provided',
      });
    });
  });

  describe('logout', () => {
    const loginUrl = 'http://login.url';

    const mockRequest = (token?: string): Partial<FastifyRequest> => {
      return {
        cookies: {
          id_token: token,
        },
        log,
      };
    };

    const mockServer = (uri?: string): Partial<FastifyInstance> => {
      return {
        oauth2: {
          generateAuthorizationUri: uri
            ? vi.fn().mockResolvedValue(uri)
            : vi.fn().mockRejectedValue(new Error('Failed')),
        },
      };
    };

    test('should logout and return login URL', async () => {
      const request = mockRequest('mock-id-token');
      const reply = mockReply();
      const server = mockServer(loginUrl);

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 204,
        statusText: 'No Content',
      }) as any;

      await logout(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(global.fetch).toHaveBeenCalled();
      expect(reply.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.any(Object)
      );
      expect(reply.clearCookie).toHaveBeenCalledWith(
        'id_token',
        expect.any(Object)
      );
      expect(reply.status).toHaveBeenCalledWith(200);
      expect(reply.send).toHaveBeenCalledWith(loginUrl);
    });

    test('should handle error when logout request fails', async () => {
      const request = mockRequest('mock-id-token');
      const reply = mockReply();
      const server = mockServer('http://login.url');

      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      }) as any;

      await logout(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(500);
      expect(reply.send).toHaveBeenCalledWith({
        error: 'Error revoking session, please try again later.',
      });
    });

    test('should handle exception during fetch', async () => {
      const request = mockRequest('mock-id-token');
      const reply = mockReply();
      const server = mockServer('http://login.url');

      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      await logout(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(reply.status).toHaveBeenCalledWith(500);
      expect(reply.send).toHaveBeenCalledWith({
        error: 'Error logging out, please try again later.',
      });
    });

    test('should skip fetch if no id_token is present', async () => {
      const request = mockRequest(undefined);
      const reply = mockReply();
      const loginUrl = 'http://login.url';
      const server = mockServer(loginUrl);

      await logout(
        request as FastifyRequest,
        reply as FastifyReply,
        server as FastifyInstance
      );

      expect(global.fetch).not.toHaveBeenCalled();
      expect(reply.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.any(Object)
      );
      expect(reply.clearCookie).toHaveBeenCalledWith(
        'id_token',
        expect.any(Object)
      );
      expect(reply.status).toHaveBeenCalledWith(200);
      expect(reply.send).toHaveBeenCalledWith(loginUrl);
    });
  });
});
