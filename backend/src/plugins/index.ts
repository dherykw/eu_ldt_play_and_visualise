// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Adriel García Díaz
 *   Victor J. Ruiperez
 *   Anthony Leon
 *   Elena Mengual Mesa
 */
import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
import ssePlugin from 'fastify-sse-v2';
import authPlugin from './auth.js';
import cookiePlugin from './cookie.js';
import { setupMorganLogger } from './logging/logger.js';

export async function registerPlugins(server: FastifyInstance) {
  // CORS
  await server.register(cors, {
    origin: [process.env.FRONTEND_URL!],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Swagger
  await server.register(import('@fastify/swagger'), {
    swagger: {
      info: {
        title: '@fastify/swagger',
        version: '0.0.0',
      },
    },
  });
  await server.register(import('@fastify/swagger-ui'), {
    routePrefix: '/api/docs',
  });

  // Auth
  await server.register(authPlugin);

  // Logger
  setupMorganLogger(server);

  // Cookie
  await server.register(cookiePlugin);

  // SSE
  await server.register(ssePlugin);
}
