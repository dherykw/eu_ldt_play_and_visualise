// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Anthony Leon
 *   Anthony Leon |NUNSYS
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';
import { HealthStatus } from '../types/health-status.enum.js';

export const HealthCheckSchema: FastifySchema = {
  tags: ['health'],
  summary: 'Application health check',
  description: 'Performs a health check across CPU, Memory, Disk and Database',
  response: {
    200: {
      description: 'Application is responding and checks were performed',
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: Object.values(HealthStatus),
          description: 'Overall application health status',
          example: HealthStatus.HEALTHY,
        },
        checks: {
          type: 'array',
          description: 'Detailed status for each health check module',
          items: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description:
                  'Name of the check (e.g., CPU, Memory, Disk, Database)',
                example: 'CPU',
              },
              status: {
                type: 'string',
                enum: Object.values(HealthStatus),
                description: 'Status of the specific health check',
                example: HealthStatus.DEGRADED,
              },
            },
            required: ['name', 'status'],
          },
        },
      },
      required: ['status', 'checks'],
      example: [
        {
          status: HealthStatus.HEALTHY,
          checks: [
            { name: 'CPU', status: HealthStatus.HEALTHY },
            { name: 'Memory', status: HealthStatus.HEALTHY },
            { name: 'Disk', status: HealthStatus.HEALTHY },
            { name: 'Database', status: HealthStatus.HEALTHY },
          ],
        },
      ],
    },
    500: {
      description: 'Health check failed due to internal error',
      type: 'object',
      properties: {
        error: { type: 'string', example: 'Internal Server Error' },
        message: {
          type: 'string',
          example: 'Unexpected error during health check',
        },
      },
      example: [
        {
          error: 'Internal Server Error',
          message: 'Unexpected error during health check',
        },
      ],
    },
  },
};
