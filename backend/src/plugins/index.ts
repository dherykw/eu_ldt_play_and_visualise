import { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import oauth2Plugin from './oauth2';
import cookiePlugin from './cookie';
import authPlugin from './auth';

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

  // Cookie
  await server.register(cookiePlugin);

  // OAuth2
  await server.register(oauth2Plugin);
}
