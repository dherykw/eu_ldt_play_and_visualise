// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import Fastify, { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as controller from '../../../src/controllers/instance.controller';
import { listInstances, publishInstance } from '../../../src/controllers/instance.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { instanceRoutes } from '../../../src/routes/instance.routes';
import { Roles } from '../../../src/types/roles.enum';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

const FAKE_BEARER_TOKEN = `Bearer fake-jwt-token-${Date.now()}`;

describe('instanceRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  const mockInstanceId = '123e4567-e89b-12d3-a456-426614674020';
  const mockReportId = '223e4567-e89b-12d3-a456-426614674020';
  const mockCreatedAt = new Date('2025-12-03').toISOString();

  beforeEach(async () => {
    server = Fastify();
    vi.spyOn(controller, 'listInstances').mockImplementation(
      async (req, reply) => {
        reply.send([
          {
            id: mockInstanceId,
            created_at: mockCreatedAt,
            report_id: mockReportId,
          },
        ]);
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Technician'],
    });

    await server.register(authPlugin);
    await instanceRoutes(server);
    await server.ready();
  });

  describe('GET /instances', () => {
    it('GET /instances returns 200 with list of instances', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/instances',
        headers: {
          authorization: FAKE_BEARER_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
        },
      ]);
    });

    it('GET /instances allow publilc access', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
      });

      const response = await server.inject({
        method: 'GET',
        url: '/instances',
        headers: {
          authorization: FAKE_BEARER_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
    });
  });
});

describe('instanceRoutes - Route Registration', () => {
  it('should register all instance routes with correct configurations', async () => {
    const mockGet = vi.fn();
    const mockPost = vi.fn();
    const mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

    const mockServer = {
      get: mockGet,
      post: mockPost,
      authorizeRoles: mockAuthorizeRoles,
    } as unknown as FastifyInstanceWithAuth;

    await instanceRoutes(mockServer);

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockPost).toHaveBeenCalledTimes(1);

    const getCall = mockGet.mock.calls[0];
    expect(getCall[0]).toBe('/instances');
    expect(getCall[1]).toHaveProperty('schema');
    expect(getCall[2]).toBe(listInstances);

    const postCall = mockPost.mock.calls[0];
    expect(postCall[0]).toBe('/instances/:instanceId/publish');
    expect(postCall[1]).toHaveProperty('schema');
    expect(postCall[2]).toBe(publishInstance);

    expect(mockAuthorizeRoles).not.toHaveBeenCalled();
  });
});
