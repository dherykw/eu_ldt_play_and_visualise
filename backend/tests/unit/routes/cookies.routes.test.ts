// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import Fastify from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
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

    server.addHook('onRequest', (request: any, reply: any, done: any) => {
      request.raw.context ??= {};
      done();
    });

    await server.register(CookiesRoutes);
    await server.ready();
  });

  test('GET /cookies returns 200 OK on successful retrieval', async () => {
    const mockCookiesData = [
      {
        id: '1',
        name: 'cookie1',
      },
      {
        id: '2',
        name: 'cookie2',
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

  test('GET /cookies returns 500 Internal Server Error on database connection error', async () => {
    const connectionError = new Error('Connection refused to database');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(connectionError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    const responseBody = response.json();
    expect(responseBody.error).toBe('Error finding cookies');
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 500 Internal Server Error on timeout error', async () => {
    const timeoutError = new Error('Query timeout exceeded');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(timeoutError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    const responseBody = response.json();
    expect(responseBody.error).toBe('Error finding cookies');
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 500 Internal Server Error on validation error', async () => {
    const validationError = new Error('SequelizeValidationError: Invalid data');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(validationError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    const responseBody = response.json();
    expect(responseBody.error).toBe('Error finding cookies');
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 500 Internal Server Error on unexpected error', async () => {
    const unknownError = new Error('Some unexpected error');

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(unknownError);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    const responseBody = response.json();
    expect(responseBody.error).toBe('Error finding cookies');
    expect(Cookie.findAll).toHaveBeenCalled();
  });

  test('GET /cookies returns 500 Internal Server Error on non-Error rejection', async () => {
    const nonErrorObject = 'String error';

    vi.spyOn(Cookie, 'findAll').mockRejectedValue(nonErrorObject);

    const response = await server.inject({
      method: 'GET',
      url: '/cookies',
    });

    expect(response.statusCode).toBe(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    const responseBody = response.json();
    expect(responseBody.error).toBe('Error finding cookies');
    expect(Cookie.findAll).toHaveBeenCalled();
  });
});
