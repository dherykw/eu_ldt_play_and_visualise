import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
import authPlugin from './auth.ts';
import { setupMorganLogger } from './logging/logger.ts';

export async function registerPlugins(server: FastifyInstance) {
  // CORS
  await server.register(cors, {
    origin: true,
    credentials: true,
  });

  // Swagger
  await server.register(import('@fastify/swagger'));
  await server.register(import('@fastify/swagger-ui'), {
    routePrefix: '/docs',
  });

  // Autenticación
  await server.register(authPlugin);

  // Logger
  setupMorganLogger(server);
}
