import { FastifyInstance } from 'fastify';
import { HealthCheckSchema } from '../schemas/healt-check.schema.ts';
import { healthCheck } from '@controllers/health-check.controller.ts';

export async function healthCheckRoutes(server: FastifyInstance) {
  server.get('/healthz', { schema: HealthCheckSchema }, healthCheck);
}
