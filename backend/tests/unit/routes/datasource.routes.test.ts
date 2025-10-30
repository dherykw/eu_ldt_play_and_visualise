// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import Fastify from 'fastify';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/datasource.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { datasourceRoutes } from '../../../src/routes/datasource.routes';

describe('datasourceRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();

    vi.spyOn(controller, 'getDataSourceById').mockImplementation(
      async (req, reply) => {
        reply.send({
          id: req.params.dataSourceId,
          name: 'Mock Data Source',
          type: 'DATABASE',
          configuration: {},
        });
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Admin'],
    });

    await server.register(authPlugin);
    await datasourceRoutes(server);
    await server.ready();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test('GET /dataSources/:dataSourceId calls getDataSourceById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Mock Data Source',
    });
    expect(controller.getDataSourceById).toHaveBeenCalled();
  });

  test('GET /dataSources/:dataSourceId denies access if user does not have Admin role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.getDataSourceById).not.toHaveBeenCalled();
  });
});
