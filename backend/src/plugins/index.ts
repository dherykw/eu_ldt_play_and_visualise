import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
import authPlugin from './auth.js';
import cookiePlugin from './cookie.js';
import { setupMorganLogger } from './logging/logger.js';

export async function registerPlugins(server: FastifyInstance) {
  // CORS
  await server.register(cors, {
    origin: true,
    credentials: true,
  });

  // Swagger
  await server.register(import('@fastify/swagger'));
  await server.register(import('@fastify/swagger-ui'), {
    routePrefix: '/api/docs',
  });

  // Auth
  await server.register(authPlugin);

  // Logger
  setupMorganLogger(server);
  // Cookie
  await server.register(cookiePlugin);
}
