import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
import authPlugin from './auth';
import cookiePlugin from './cookie';
import { setupMorganLogger } from './logging/logger';
import oauth2Plugin from './oauth2';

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

  // Auth
  await server.register(authPlugin);

  // Logger
  setupMorganLogger(server);
  // Cookie
  await server.register(cookiePlugin);

  // OAuth2
  await server.register(oauth2Plugin);
}
