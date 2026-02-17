// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import Fastify, { FastifyInstance } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';
import {
  createUserCookiesPolicy,
  findCookiePolicyByUserId,
  updateUserCookiesPolicy,
} from '../../../src/controllers/cookies-policy.controller';
import { CookiesPolicyRoutes } from '../../../src/routes/cookies-policy.routes';
import { Roles } from '../../../src/types/roles.enum';
import { ACCESS_TOKEN_MOCK } from '../../constants';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

vi.mock('../../../src/controllers/cookies-policy.controller');

describe('CookiesPolicyRoutes', () => {
  let server: FastifyInstance;

  beforeEach(async () => {
    vi.clearAllMocks();

    server = Fastify();

    server.decorate('authorizeRoles', () => async () => {});

    await server.register(CookiesPolicyRoutes);
    await server.ready();
  });

  afterEach(async () => {
    await server.close();
  });

  describe('POST /cookies/cookiePolicy', () => {
    test('should call createUserCookiesPolicy controller successfully', async () => {
      const mockRequestBody = [
        {
          acceptance_datetime: new Date('2025-01-01'),
          cookie_id: 'cookie-1',
        },
        {
          acceptance_datetime: new Date('2025-01-01'),
          cookie_id: 'cookie-2',
        },
      ];

      const mockResponse = {
        data: [
          {
            acceptance_datetime: '2025-01-01T00:00:00.000Z',
            cookie_id: 'cookie-1',
            user_id: 'user-123',
          },
          {
            acceptance_datetime: '2025-01-01T00:00:00.000Z',
            cookie_id: 'cookie-2',
            user_id: 'user-123',
          },
        ],
      };

      vi.mocked(createUserCookiesPolicy).mockImplementation(
        async (request, reply) => {
          reply.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(mockResponse);
        }
      );

      const response = await server.inject({
        method: 'POST',
        url: '/cookies/cookiePolicy',
        payload: mockRequestBody,
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_CREATED);
      expect(response.json()).toEqual(mockResponse);
      expect(createUserCookiesPolicy).toHaveBeenCalled();
    });

    test('should handle validation errors', async () => {
      const invalidRequestBody = {
        invalid: 'data',
      };

      const response = await server.inject({
        method: 'POST',
        url: '/cookies/cookiePolicy',
        payload: invalidRequestBody,
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toHaveProperty('error');
    });

    test('should handle controller errors', async () => {
      const mockRequestBody = [
        {
          acceptance_datetime: new Date('2025-01-01'),
          cookie_id: 'cookie-1',
        },
      ];

      vi.mocked(createUserCookiesPolicy).mockImplementation(
        async (request, reply) => {
          reply.status(400).send({
            error: 'Bad Request',
            details: 'Cookie policy already accepted',
          });
        }
      );

      const response = await server.inject({
        method: 'POST',
        url: '/cookies/cookiePolicy',
        payload: mockRequestBody,
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({
        error: 'Bad Request',
        details: 'Cookie policy already accepted',
      });
      expect(createUserCookiesPolicy).toHaveBeenCalled();
    });
  });

  describe('GET /cookies/cookiePolicy/:userId', () => {
    test('should call findCookiePolicyByUserId controller successfully', async () => {
      const userId = 'user-123';

      vi.clearAllMocks();
      vi.mocked(findCookiePolicyByUserId).mockImplementation(
        async (request, reply) => {
          reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([{ id: '1' }]);
        }
      );

      const response = await server.inject({
        method: 'GET',
        url: `/cookies/cookiePolicy/${userId}`,
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(findCookiePolicyByUserId).toHaveBeenCalled();
      expect(response.json()).toBeDefined();
    });

    test('should return empty array when no policy found', async () => {
      const userId = 'user-456';

      vi.mocked(findCookiePolicyByUserId).mockImplementation(
        async (request, reply) => {
          reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([]);
        }
      );

      const response = await server.inject({
        method: 'GET',
        url: `/cookies/cookiePolicy/${userId}`,
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.json()).toEqual([]);
      expect(findCookiePolicyByUserId).toHaveBeenCalled();
    });

    test('should handle controller errors', async () => {
      const userId = 'user-789';

      vi.mocked(findCookiePolicyByUserId).mockImplementation(
        async (request, reply) => {
          reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
            error: 'Error finding user cookies policy',
            details: 'Database connection failed',
          });
        }
      );

      const response = await server.inject({
        method: 'GET',
        url: `/cookies/cookiePolicy/${userId}`,
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
      });

      expect(response.statusCode).toBe(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(response.json()).toEqual({
        error: 'Error finding user cookies policy',
        details: 'Database connection failed',
      });
      expect(findCookiePolicyByUserId).toHaveBeenCalled();
    });

    test('should handle unauthorized access', async () => {
      const userId = 'user-unauthorized';

      vi.mocked(findCookiePolicyByUserId).mockImplementation(
        async (request, reply) => {
          reply.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
            error: 'Unauthorized access to user cookies policy',
          });
        }
      );

      const response = await server.inject({
        method: 'GET',
        url: `/cookies/cookiePolicy/${userId}`,
        cookies: {
          access_token: ACCESS_TOKEN_MOCK,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED);
      expect(response.json()).toEqual({
        error: 'Unauthorized access to user cookies policy',
      });
      expect(findCookiePolicyByUserId).toHaveBeenCalled();
    });

    test('should handle non-existent routes', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/cookies/nonexistent-route',
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('Route configuration', () => {
    test('should have correct route paths and methods', () => {
      const routes = server.printRoutes();
      expect(routes).toContain('cookies/cookiePolicy (POST, PUT)');
      expect(routes).toContain(':userId (GET, HEAD)');
    });
  });
});

describe('CookiesPolicyRoutes - Route Registration', () => {
  it('should register all cookies policy routes with correct configurations', async () => {
    const mockPost = vi.fn();
    const mockGet = vi.fn();
    const mockPut = vi.fn();
    const mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

    const mockServer = {
      post: mockPost,
      get: mockGet,
      put: mockPut,
      authorizeRoles: mockAuthorizeRoles,
    } as unknown as FastifyInstanceWithAuth;

    await CookiesPolicyRoutes(mockServer);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockPut).toHaveBeenCalledTimes(1);

    const postCall = mockPost.mock.calls[0];
    expect(postCall[0]).toBe('/cookies/cookiePolicy');
    expect(postCall[1]).toHaveProperty('preValidation');
    expect(postCall[1].preValidation).toHaveLength(1);
    expect(postCall[1]).toHaveProperty('schema');
    expect(postCall[2]).toBe(createUserCookiesPolicy);

    const getCall = mockGet.mock.calls[0];
    expect(getCall[0]).toBe('/cookies/cookiePolicy/:userId');
    expect(getCall[1]).toHaveProperty('preValidation');
    expect(getCall[1].preValidation).toHaveLength(1);
    expect(getCall[1]).toHaveProperty('schema');
    expect(getCall[2]).toBe(findCookiePolicyByUserId);

    const putCall = mockPut.mock.calls[0];
    expect(putCall[0]).toBe('/cookies/cookiePolicy');
    expect(putCall[1]).toHaveProperty('preValidation');
    expect(putCall[1].preValidation).toHaveLength(1);
    expect(putCall[1]).toHaveProperty('schema');
    expect(putCall[2]).toBe(updateUserCookiesPolicy);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(3);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
      Roles.USER,
    ]);
  });
});
