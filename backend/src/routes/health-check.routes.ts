import { FastifyInstance } from 'fastify';
import { healthCheck } from '@controllers/health-check.controller';
import { HealthCheckSchema } from '../schemas/healt-check.schema';

export async function healthCheckRoutes(server: FastifyInstance) {
  server.get('/healthz', { schema: HealthCheckSchema }, healthCheck);
}
