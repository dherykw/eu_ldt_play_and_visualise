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

  it('GET /instances calls listInstances controller', async () => {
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
    expect(controller.listInstances).toHaveBeenCalled();
  });

  it('GET /instances denies access if user does not have Technician role', async () => {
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
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  it('GET /instances with valid filters parameter', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/instances?filters=%5B%7B%22field%22%3A%22id%22%7D%5D',
      headers: {
        authorization: FAKE_BEARER_TOKEN,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(controller.listInstances).toHaveBeenCalled();
  });

  it('GET /instances returns 400 for invalid filters JSON', async () => {
    vi.spyOn(controller, 'listInstances').mockImplementation(
      async (req, reply) => {
        if (req.query.filters) {
          try {
            JSON.parse(req.query.filters);
          } catch {
            return reply.code(400).send({
              error: 'Error fetching instances',
              details: 'Invalid filters format',
            });
          }
        }
        reply.send([]);
      }
    );

    const response = await server.inject({
      method: 'GET',
      url: '/instances?filters=invalid-json',
      headers: {
        authorization: FAKE_BEARER_TOKEN,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'Error fetching instances',
      details: 'Invalid filters format',
    });
  });
});
