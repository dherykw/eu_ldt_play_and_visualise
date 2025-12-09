// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';

const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
};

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
        owner_id: { type: 'string', format: 'uuid' },
        scope: { type: 'string', enum: ['PUBLIC', 'RESTRICTED', 'PRIVATE'] },
        map_id: { type: 'string', format: 'uuid' },
      },
    },
  },
};

export const listInstanceSchema: FastifySchema = {
  tags: ['Instances'],
  summary: 'List all instances',
  description: 'Retrieves a list of all instances',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'array',
      items: instanceItemSchema,
      examples: [
        {
          id: '5bcfcf26-f0bd-4c03-8fee-3c47df2b8f8e',
          created_at: '2025-12-09T07:21:54.661Z',
          report_id: 'fd893e4e-dde5-448e-9744-5b3c1945f0a0',
          report: {
            id: 'fd893e4e-dde5-448e-9744-5b3c1945f0a0',
            name: 'Example Report',
            owner_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
            scope: 'PUBLIC',
            map_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          },
        },
      ],
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const getInstanceFileSchema: FastifySchema = {
  tags: ['Instances'],
  summary: 'Get instance file for download',
  description: 'Downloads the document content associated with an instance',
  params: {
    type: 'object',
    properties: {
      instanceId: { type: 'string', format: 'uuid' },
    },
    required: ['instanceId'],
  },
  response: {
    200: {
      description: 'File content',
      type: 'string',
      format: 'binary',
    },
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};
