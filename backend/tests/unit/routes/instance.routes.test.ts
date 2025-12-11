// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import Fastify from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as controller from '../../../src/controllers/instance.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { instanceRoutes } from '../../../src/routes/instance.routes';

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

    it('GET /instances denies access without proper roles', async () => {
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

      expect(response.statusCode).toBe(403);
    });
  });
});
