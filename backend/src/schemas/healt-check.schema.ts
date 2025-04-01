import { FastifySchema } from 'fastify';
import { HealthStatus } from '../types/health-status.enum.ts';

export const HealthCheckSchema: FastifySchema = {
  description: 'Check application health status',
  response: {
    200: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: Object.values(HealthStatus) },
        checks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              status: {
                type: 'string',
                enum: Object.values(HealthStatus),
              },
            },
            required: ['name', 'status'],
          },
        },
      },
      required: ['status', 'checks'],
    },
  },
};
