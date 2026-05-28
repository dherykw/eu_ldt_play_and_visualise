// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';
import { paginationSchema, standardPublicErrors } from './common-schemas.js';

const instanceItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    created_at: { type: 'string', format: 'date-time' },
    report_id: { type: 'string', format: 'uuid' },
    report: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string' },
        scope: { type: 'string', enum: ['PUBLIC', 'RESTRICTED', 'PRIVATE'] },
        map_id: { type: 'string', format: 'uuid' },
        map: {
          type: 'object',
          properties: {
            name: { type: 'string' },
          },
        },
      },
    },
    actions: {
      type: 'object',
      properties: {
        canPublish: { type: 'boolean' },
      },
    },
  },
};

export const listInstanceSchema: FastifySchema = {
  tags: ['Instances'],
  summary: 'List all instances',
  description:
    'Retrieves a list of all instances. Include page and pageSize query parameters for paginated results.',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
      page: { type: 'string', description: 'Page number (optional)' },
      pageSize: {
        type: 'string',
        description: 'Items per page (optional, max 50)',
      },
    },
  },
  response: {
    200: {
      oneOf: [
        {
          type: 'array',
          items: instanceItemSchema,
          example: [
            {
              id: '5bcfcf26-f0bd-4c03-8fee-3c47df2b8f8e',
              created_at: '2025-12-09T07:21:54.661Z',
              report_id: 'fd893e4e-dde5-448e-9744-5b3c1945f0a0',
              report: {
                id: 'fd893e4e-dde5-448e-9744-5b3c1945f0a0',
                name: 'Example Report',
                scope: 'PUBLIC',
                map_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                map: {
                  name: 'Example Map',
                },
              },
              actions: {
                canPublish: true,
              },
            },
          ],
        },
        {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: instanceItemSchema,
            },
            pagination: paginationSchema,
          },
          required: ['data', 'pagination'],
          example: {
            data: [
              {
                id: '5bcfcf26-f0bd-4c03-8fee-3c47df2b8f8e',
                created_at: '2025-12-09T07:21:54.661Z',
                report_id: 'fd893e4e-dde5-448e-9744-5b3c1945f0a0',
                report: {
                  id: 'fd893e4e-dde5-448e-9744-5b3c1945f0a0',
                  name: 'Example Report',
                  scope: 'PUBLIC',
                  map_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                  map: {
                    name: 'Example Map',
                  },
                },
                actions: {
                  canPublish: true,
                },
              },
            ],
            pagination: {
              total: 1,
              page: 1,
              pageSize: 10,
              totalPages: 1,
            },
          },
        },
      ],
    },
    ...standardPublicErrors,
  },
};

export const publishInstanceSchema: FastifySchema = {
  tags: ['Instances'],
  summary: 'Publish instance to marketplace',
  description: 'Publishes an existing instance PDF to the marketplace',
  params: {
    type: 'object',
    properties: {
      instanceId: { type: 'string', format: 'uuid' },
    },
    required: ['instanceId'],
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      categories: { type: 'string' },
      licence: { type: 'string' },
      price: { type: 'number' },
    },
    required: ['name', 'description', 'categories', 'licence'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
      },
    },
    ...standardPublicErrors,
  },
};
