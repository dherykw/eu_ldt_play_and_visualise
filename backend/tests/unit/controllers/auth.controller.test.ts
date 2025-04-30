import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  callback,
  getLoginUrl,
  getUser,
} from '../../../src/controllers/auth.controller';
import { User } from '../../../src/types/user.model';
import { MOCK_USER } from '../../user-data.mock';

const INVALID_TOKEN_MOCK = 'invalid-token';
const ACCESS_TOKEN_MOCK = 'token';

const log = {
  info: vi.fn(),
  child: vi.fn().mockReturnThis(),
  level: 'info',
  fatal: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
  trace: vi.fn(),
  silent: vi.fn().mockReturnValue(false), // mock 'silent' property
};

const mockReply = (): Partial<FastifyReply> => {
  return {
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
    setCookie: vi.fn(),
    redirect: vi.fn(),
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
      token: { access_token: string };
    }): Partial<FastifyInstance> => {
      return {
        oauth2: {
          getAccessTokenFromAuthorizationCodeFlow: access_token
            ? vi.fn().mockResolvedValue(access_token)
            : vi.fn().mockRejectedValue(new Error('Failed')),
        },
      };
    };

    test('should set cookie and redirect if code is valid', async () => {
      const tokenResponse = { token: { access_token: 'test-access-token' } };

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
});
