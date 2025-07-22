import Fastify from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Cookie } from '../../../src/models/cookie.model';
import { CookiesRoutes } from '../../../src/routes/cookies.routes';

describe('CookiesRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = Fastify();

    server.decorate(
      'authorizeRoles',
      () => (request: any, reply: any, done: any) => done()
    );

    await server.register(CookiesRoutes);
    await server.ready();
  });

  test('GET /cookies returns 200 OK on successful retrieval', async () => {
    const mockCookiesData = [
      {
        id: '1',
        name: 'cookie1',
        content: 'content1',
      },
      {
        id: '2',
        name: 'cookie2',
        content: 'content2',
      },
    ];

    const mockSequelizeCookies = mockCookiesData.map((data) => ({
      dataValues: {
        ...data,
        createdAt: new Date().toISOString(),
        deletedAt: null,
      },
      toJSON: () => data,
    })) as any;

    vi.spyOn(Cookie, 'findAll').mockResolvedValue(mockSequelizeCookies);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(response.json()).toEqual(mockCookiesData);
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 503 Service Unavailable on database connection error', async () => {
    const connectionError = new Error('Connection refused to database');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(connectionError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_SERVICE_UNAVAILABLE
    );
    expect(response.json()).toEqual({
      error: 'Database connection error',
      details: 'Service temporarily unavailable',
    });
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 408 Request Timeout on timeout error', async () => {
    const timeoutError = new Error('Query timeout exceeded');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(timeoutError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_REQUEST_TIMEOUT
    );
    expect(response.json()).toEqual({
      error: 'Request timeout',
      details: 'The request took too long to process',
    });
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 400 Bad Request on Sequelize validation error', async () => {
    const validationError = new Error('SequelizeValidationError: Invalid data');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(validationError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(response.json()).toEqual({
      error: 'Data validation error',
      details:
        'Error retrieving cookies: Error: SequelizeValidationError: Invalid data',
    });
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 500 Internal Server Error on unknown error', async () => {
    const unknownError = new Error('Some unexpected error');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(unknownError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(response.json()).toEqual({
      error: 'Error finding cookies',
      details: 'Error retrieving cookies: Error: Some unexpected error',
    });
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 500 Internal Server Error on non-Error object', async () => {
    const nonErrorObject = 'String error';

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(nonErrorObject);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(response.json()).toEqual({
      error: 'Error finding cookies',
      details: 'Error retrieving cookies: String error',
    });
    expect(Cookie.findAll).toHaveBeenCalled();
  });
});
