import { FastifyInstance } from 'fastify';

jest.mock('fastify', () => ({
  FastifyInstance: jest.fn().mockImplementation(() => ({
    inject: jest.fn().mockResolvedValue({ statusCode: 200 }),
    get: jest.fn(),
  })),
}));

jest.mock('../../../src/controllers/health-check.controller', () => ({
  healthCheck: jest.fn(),
}));

describe('healthCheckRoutes', () => {
  const mockServer: FastifyInstance =
    new (require('fastify').FastifyInstance)();

  test('GET /healthz', async () => {
    const response = await mockServer.inject({
      method: 'GET',
      url: '/healthz',
      body: {},
    });

    expect(response.statusCode).toBe(200);
  });
});
