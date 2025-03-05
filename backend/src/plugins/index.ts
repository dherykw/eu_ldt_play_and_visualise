import { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import authPlugin from './auth.ts';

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
}
