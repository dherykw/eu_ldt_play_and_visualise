import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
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
}
