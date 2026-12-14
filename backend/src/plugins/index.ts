// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Victor J. Ruiperez
 *   Anthony Leon
 *   Elena Mengual Mesa
 */
import cors from '@fastify/cors';
import {
  FastifyError,
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from 'fastify';
import ssePlugin from 'fastify-sse-v2';
import { authProvider } from '../providers/provider-resolver.js';
import { reassembleAccessToken } from '../services/auth-back.service.js';
import { Roles } from '../types/roles.enum.js';
import authPlugin from './auth.js';
import cookiePlugin from './cookie.js';
import { registerMunicipalAuthorization } from '../tenancy/authorization.js';
import { setupMorganLogger } from './logging/logger.js';

async function authenticateSwaggerAccess(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const loginUrl = await authProvider.getLoginUrl();

  try {
    const { roles } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    if (![Roles.ADMIN, Roles.TECHNICIAN].some((role) => roles.includes(role))) {
      return reply.redirect(loginUrl);
    }
  } catch {
    return reply.redirect(loginUrl);
  }
}

export async function registerPlugins(server: FastifyInstance) {
  server.setErrorHandler(
    (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
      if (error.validation) {
        request.raw.context ??= {};
        request.raw.context.errorMessage = JSON.stringify(error.validation);
        request.raw.context.file = 'plugins/index.ts';
        request.raw.context.function = 'registerPlugins.error.validation';

        return reply.status(400).send({ error: 'Invalid attributes' });
      }
      return reply.send(error);
    }
  );

  server.addHook('onSend', async (request, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff');
  });

  await server.register(cors, {
    origin: [process.env.FRONTEND_URL!],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await server.register(authPlugin);
  await server.register(cookiePlugin);

  server.addHook('onRequest', async (request) => {
    if (request.cookies && !request.cookies.access_token) {
      const token = reassembleAccessToken(request.cookies);
      if (token) {
        request.cookies.access_token = token;
      }
    }
  });

  await server.register(import('@fastify/swagger'), {
    swagger: {
      info: {
        title: '@fastify/swagger',
        version: '0.0.0',
      },
    },
  });

  await server.register(async (instance: FastifyInstance) => {
    instance.addHook('onRequest', authenticateSwaggerAccess);

    await instance.register(import('@fastify/swagger-ui'), {
      routePrefix: '/api/docs',
    });
  });

  setupMorganLogger(server);
  await server.register(ssePlugin);
  registerMunicipalAuthorization(server);
}
