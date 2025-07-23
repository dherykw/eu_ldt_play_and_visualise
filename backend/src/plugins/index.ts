import { fastifyConnectPlugin } from '@connectrpc/connect-fastify';
import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
import authPlugin from './auth.js';
import cookiePlugin from './cookie.js';
import { setupMorganLogger } from './logging/logger.js';

import { UpdateLayerService } from '../grpc-gen/layer_update_pb.js';
import { grpcAuthInterceptor } from './grpc_connect/grpcAuthInterceptor.js';
import updateLayerServiceImpl from './grpc_connect/updateLayerServiceImpl.js';

export async function registerPlugins(server: FastifyInstance) {
  // CORS
  await server.register(cors, {
    origin: [process.env.FRONTEND_URL!],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // gRPC Connect
  await server.register(fastifyConnectPlugin, {
    prefix: '/api',
    routes: (router) => {
      router.service(UpdateLayerService, updateLayerServiceImpl, {
        interceptors: [grpcAuthInterceptor],
      });
    },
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
