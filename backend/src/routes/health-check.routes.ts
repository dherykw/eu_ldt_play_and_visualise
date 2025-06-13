import { FastifyInstance } from 'fastify';
import { healthCheck } from '@controllers/health-check.controller.js';
import { HealthCheckSchema } from '../schemas/healt-check.schema.js';

export async function healthCheckRoutes(server: FastifyInstance) {
  server.get('/healthz', { schema: HealthCheckSchema }, healthCheck);
}
