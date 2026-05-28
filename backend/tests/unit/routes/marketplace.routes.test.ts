// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import Fastify, { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as controller from '../../../src/controllers/marketplace.controller';
import { getPublishCategories } from '../../../src/controllers/marketplace.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { marketplaceRoutes } from '../../../src/routes/marketplace.routes';
import { Roles } from '../../../src/types/roles.enum';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

const fakeBearerToken = `Bearer fake-jwt-token-${Date.now()}`;

describe('marketplaceRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();
    process.env.JWT_SECRET = 'test-secret';

    vi.spyOn(controller, 'getPublishCategories').mockImplementation(
      async (req, reply) => {
        reply.send([
          { id: '1', name: 'Category 1', description: 'Description 1' },
          { id: '2', name: 'Category 2', description: 'Description 2' },
        ]);
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: [Roles.ADMIN],
    });

    await server.register(authPlugin);
    await marketplaceRoutes(server);
    await server.ready();
  });

  describe('GET /marketplace/categories', () => {
    it('should return 200 with categories list', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/marketplace/categories',
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const payload = JSON.parse(response.payload);
      expect(Array.isArray(payload)).toBe(true);
      expect(payload).toHaveLength(2);
      expect(payload[0]).toHaveProperty('id');
      expect(payload[0]).toHaveProperty('name');
      expect(payload[0]).toHaveProperty('description');
    });

    it('should return 401 if no token is provided', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/marketplace/categories',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('marketplaceRoutes - Route Registration', () => {
    it('should register all marketplace routes with correct configurations', async () => {
      const mockGet = vi.fn();
      const mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

      const mockServer = {
        get: mockGet,
        authorizeRoles: mockAuthorizeRoles,
      } as unknown as FastifyInstanceWithAuth;

      await marketplaceRoutes(mockServer);

      expect(mockGet).toHaveBeenCalledTimes(1);

      const getCall = mockGet.mock.calls[0];
      expect(getCall[0]).toBe('/marketplace/categories');
      expect(getCall[1]).toHaveProperty('preValidation');
      expect(getCall[1].preValidation).toHaveLength(1);
      expect(getCall[1]).toHaveProperty('schema');
      expect(getCall[2]).toBe(getPublishCategories);
    });
  });
});
