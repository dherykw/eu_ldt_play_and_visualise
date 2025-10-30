// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import Fastify from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { healthCheckRoutes } from '../../../src/routes/health-check.routes';
import * as healthCheckController from '../../../src/controllers/health-check.controller';
import { HealthStatus } from '../../../src/types/health-status.enum';

describe('healthCheckRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();

    vi.spyOn(healthCheckController, 'healthCheck').mockImplementation(
      async (req, reply) => {
        const healthResult = {
          status: HealthStatus.HEALTHY,
          checks: [
            { name: 'CPU', status: HealthStatus.HEALTHY },
            { name: 'Memory', status: HealthStatus.HEALTHY },
          ],
        };
        reply.code(200).send(healthResult);
        return healthResult;
      }
    );

    await server.register(healthCheckRoutes);
    await server.ready();
  });

  test('GET /healthz returns 200 OK on success', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/healthz',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: HealthStatus.HEALTHY,
      checks: [
        { name: 'CPU', status: HealthStatus.HEALTHY },
        { name: 'Memory', status: HealthStatus.HEALTHY },
      ],
    });
    expect(healthCheckController.healthCheck).toHaveBeenCalled();
  });
});
