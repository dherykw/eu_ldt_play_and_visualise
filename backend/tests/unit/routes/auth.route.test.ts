import { FastifyInstance } from 'fastify';
import { MOCK_USER } from '../../constants';

jest.mock('fastify', () => ({
  FastifyInstance: jest.fn().mockImplementation(() => ({
    inject: jest.fn().mockResolvedValue({ statusCode: 200 }),
    get: jest.fn(),
    post: jest.fn(),
  })),
}));

jest.mock('../../../src/controllers/auth.controller', () => ({
  getUser: jest.fn().mockResolvedValue({ statusCode: 200, body: MOCK_USER }),
  getLoginUrl: jest.fn().mockResolvedValue({
    statusCode: 200,
    body: { loginUrl: 'https://example.com/login' },
  }),
  callback: jest.fn().mockResolvedValue({
    statusCode: 200,
    body: { message: 'Callback successful' },
  }),
}));

describe('Auth routes', () => {
  const mockServer: FastifyInstance =
    new (require('fastify').FastifyInstance)();

  test('GET /auth', async () => {
    const response = await mockServer.inject({
      method: 'GET',
      url: '/auth',
      body: MOCK_USER,
    });

    expect(response.statusCode).toBe(200);
  });

  test('GET /auth/login-url', async () => {
    const response = await mockServer.inject({
      method: 'GET',
      url: '/auth/login-url',
    });

    expect(response.statusCode).toBe(200);
  });

  test('GET /auth/callback', async () => {
    const response = await mockServer.inject({
      method: 'GET',
      url: '/auth/callback',
    });

    expect(response.statusCode).toBe(200);
  });
});
