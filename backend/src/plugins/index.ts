import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
import { fastifyConnectPlugin } from '@connectrpc/connect-fastify';
import { UpdateLayerService } from '@eu-ldt-play-and-visualize/grpc-client';
import authPlugin from './auth.js';
import cookiePlugin from './cookie.js';
import { setupMorganLogger } from './logging/logger.js';

import updateLayerServiceImpl from './grpc_connect/updateLayerServiceImpl.js';
// import { grpcAuthInterceptor } from './grpc_connect/grpcAuthInterceptor.js';

export async function registerPlugins(server: FastifyInstance) {
  // CORS
  await server.register(cors, {
    origin: true,
    credentials: true,
  });

  // gRPC Connect
  await server.register(fastifyConnectPlugin, {
    prefix: '/api',
    routes: (router) => {
      router.service(UpdateLayerService, updateLayerServiceImpl, {});
      // router.service(UpdateLayerService, updateLayerServiceImpl, {
      //   interceptors: [grpcAuthInterceptor],
      // });
    },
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
}
