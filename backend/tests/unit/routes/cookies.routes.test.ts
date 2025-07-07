import Fastify from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CookiesRoutes } from '../../../src/routes/cookies.routes';
import { Cookie } from '../../../src/models/cookie.model';

describe('CookiesRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();
    await server.register(CookiesRoutes);
    await server.ready();
  });

  test('GET /cookies returns 200 OK on successful retrieval', async () => {
    const mockCookiesData = [
      {
        id: '1',
        name: 'cookie1',
        content: 'content1',
        createdAt: new Date().toISOString(),
        deletedAt: null,
      },
      {
        id: '2',
        name: 'cookie2',
        content: 'content2',
        createdAt: new Date().toISOString(),
        deletedAt: null,
      },
    ];

    const mockSequelizeCookies = mockCookiesData.map((data) => ({
      dataValues: data,
      toJSON: () => data,
    })) as any;

    vi.spyOn(Cookie, 'findAll').mockResolvedValue(mockSequelizeCookies);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      message: 'Cookies retrieved successfully',
      data: mockCookiesData,
    });
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 400 Bad Request on controller error', async () => {
    const errorMessage = 'Unexpected Error';
    const errorDetails = { message: 'Service unavailable' };

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(
      new Error(errorDetails.message)
    );

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      message: errorMessage,
      err: {},
    });
    expect(Cookie.findAll).toHaveBeenCalled();
  });
});
