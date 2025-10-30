// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Anthony Leon |NUNSYS
 *   Anthony Leon
 */
import { FastifyInstance } from 'fastify';
import { healthCheck } from '@controllers/health-check.controller.js';
import { HealthCheckSchema } from '../schemas/healt-check.schema.js';

export async function healthCheckRoutes(server: FastifyInstance) {
  server.get('/healthz', { schema: HealthCheckSchema }, healthCheck);
}
