import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  callback,
  getLoginUrl,
  getUser,
} from '../../../src/controllers/auth.controller';
import { MOCK_USER } from '../../constants';

jest.mock('fastify', () => ({
  FastifyRequest: jest.fn(),
  FastifyReply: jest.fn(),
  FastifyInstance: jest.fn(),
}));

let mockRequest: FastifyRequest;
let mockReply: FastifyReply;
let mockServer: FastifyInstance;

describe('getUser', () => {
  beforeEach(() => {
    mockRequest = {
      cookies: { access_token: 'test-token' },
      log: {
        error: jest.fn(),
      },
    } as any;

    mockReply = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
    } as any;

    mockServer = {
      oauth2: {
        userinfo: jest.fn(),
      },
    } as any;
  });

  test('should return Unauthorized if no token is provided', async () => {
    mockRequest.cookies.access_token = undefined;

    await getUser(mockRequest, mockReply, mockServer);

    expect(mockReply.status).toHaveBeenCalledWith(401);
    expect(mockReply.send).toHaveBeenCalledWith({ error: 'Unauthorized' });
  });

  test('should return Unauthorized if token is not valid', async () => {
    const error = new Error('Some error');
    (mockServer.oauth2.userinfo as jest.Mock).mockRejectedValue(error);

    await getUser(mockRequest, mockReply, mockServer);

    expect(mockRequest.log.error).toHaveBeenCalledWith(error);
    expect(mockReply.status).toHaveBeenCalledWith(401);
    expect(mockReply.send).toHaveBeenCalledWith({ error: 'Unauthorized' });
  });

  test('should return user data when valid token is provided', async () => {
    (mockServer.oauth2.userinfo as jest.Mock).mockResolvedValue(MOCK_USER);

    await getUser(mockRequest, mockReply, mockServer);

    expect(mockServer.oauth2.userinfo).toHaveBeenCalledWith('test-token');
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(MOCK_USER);
  });
});

describe('getLoginUrl', () => {
  const loginUrl = 'http://test/login';

  beforeEach(() => {
    mockRequest = {
      log: {
        error: jest.fn(),
      },
    } as any;

    mockReply = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
    } as any;

    mockServer = {
      oauth2: {
        generateAuthorizationUri: jest.fn(),
      },
    } as any;
  });

  test('should return login url', async () => {
    (mockServer.oauth2.generateAuthorizationUri as jest.Mock).mockResolvedValue(
      loginUrl
    );

    await getLoginUrl(mockRequest, mockReply, mockServer);

    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(loginUrl);
  });

  test('should return Authentication failed if any error occurred', async () => {
    const error = new Error('Some error');
    (mockServer.oauth2.generateAuthorizationUri as jest.Mock).mockRejectedValue(
      error
    );

    await getLoginUrl(mockRequest, mockReply, mockServer);

    expect(mockRequest.log.error).toHaveBeenCalledWith(error);
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Authentication failed',
    });
  });
});

describe('callback', () => {
  beforeEach(() => {
    mockRequest = {
      query: { code: 'test-code' },
      log: {
        error: jest.fn(),
      },
    } as any;

    mockReply = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
      setCookie: jest.fn(),
      redirect: jest.fn(),
    } as any;

    mockServer = {
      oauth2: {
        getAccessTokenFromAuthorizationCodeFlow: jest.fn(),
      },
    } as any;
  });

  test('should set cookie and redirect if code is valid', async () => {
    const tokenResponse = { token: { access_token: 'test-access-token' } };
    (mockServer.oauth2.getAccessTokenFromAuthorizationCodeFlow as jest.Mock).mockResolvedValue(tokenResponse);

    await callback(mockRequest, mockReply, mockServer);

    expect(mockReply.setCookie).toHaveBeenCalledWith('access_token', 'test-access-token', expect.objectContaining({
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    }));
    expect(mockReply.redirect).toHaveBeenCalledWith(process.env.FRONTEND_URL ?? '');
  });

  test('should handle errors during token exchange', async () => {
    const error = new Error('Some error');
    (mockServer.oauth2.getAccessTokenFromAuthorizationCodeFlow as jest.Mock).mockRejectedValue(error);

    await callback(mockRequest, mockReply, mockServer);

    expect(mockRequest.log.error).toHaveBeenCalledWith(error);
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({ error: 'Authentication failed' });
  });

  test('should return 400 if no code is provided', async () => {
    mockRequest = {
      query: { code: undefined },
      log: {
        error: jest.fn(),
      },
    } as any;

    await callback(mockRequest, mockReply, mockServer);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({ error: 'No code provided' });
  });
});
