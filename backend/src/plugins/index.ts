import { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import authPlugin from './auth';

export async function registerPlugins(server: FastifyInstance) {
  // CORS
  await server.register(cors, {
    origin: true, // Permitir cualquier origen, ajústalo según tus necesidades
    credentials: true,
  });

  // Swagger
  await server.register(import('@fastify/swagger'));
  await server.register(import('@fastify/swagger-ui'), {
      routePrefix: '/docs'
  });

  // Autenticación
  await server.register(authPlugin);
}
