// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';

export const assetItemSchema = {
  type: 'object',
  description: 'Asset information',
  properties: {
    id: {
      type: 'string',
      format: 'uuid',
    },
    name: { type: 'string' },
    type: { type: 'string' },
    owner: {
      type: 'string',
      format: 'uuid',
    },
    created_at: {
      type: 'string',
      format: 'date-time',
    },
    last_modified: {
      type: 'string',
      format: 'date-time',
    },
    deleted: {
      type: 'boolean',
    },
    lineage: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          timestap: { type: 'string', format: 'date-time' },
          asset_id: { type: 'string', format: 'uuid' },
          relation: { type: 'string', enum: ['PARENT', 'CHILD'] },
        },
      },
    },
    changes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          timestap: { type: 'string', format: 'date-time' },
          user_id: { type: 'string', format: 'uuid' },
          action: { type: 'string', enum: ['CREATE', 'UPDATE', 'DELETE'] },
          fields: {
            type: 'array',
            items: {
              type: 'string',
            },
          },
        },
      },
    },
  },
};

export const listAssetsItems = {
  type: 'array',
  items: assetItemSchema,
};

const assetParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: {
    id: { type: 'string', format: 'uuid' },
  },
};

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
};

export const getAssetSchema: FastifySchema = {
  tags: ['Assets'],
  summary: 'Get asset by ID',
  description: 'Returns a single asset by its ID',
  params: assetParamsSchema,
  response: {
    200: {
      ...assetItemSchema,
      example: [
        {
          id: 'a1s2s3e4-t5i6-7890-abcd-ef1234567890',
          name: 'Traffic Dataset 2025',
          type: 'dataset',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          created_at: '2025-01-01T10:00:00Z',
          last_modified: '2025-01-15T14:30:00Z',
          deleted: false,
          lineage: [
            {
              timestap: '2025-01-10T12:00:00Z',
              asset_id: 'parent-asset-id',
              relation: 'PARENT',
            },
          ],
          changes: [
            {
              timestap: '2025-01-01T10:00:00Z',
              user_id: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
              action: 'CREATE',
              fields: ['name', 'type'],
            },
          ],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid asset ID format' }],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Asset not found' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve asset',
        },
      ],
    },
  },
};

export const getAllAssetsSchema: FastifySchema = {
  tags: ['Assets'],
  summary: 'Get assets by filter',
  description: 'Returns all assets with the filter',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
    },
  },
  response: {
    200: {
      ...listAssetsItems,
      example: [
        {
          id: 'a1s2s3e4-t5i6-7890-abcd-ef1234567890',
          name: 'Traffic Dataset 2025',
          type: 'dataset',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          created_at: '2025-01-01T10:00:00Z',
          last_modified: '2025-01-15T14:30:00Z',
          deleted: false,
          lineage: [],
          changes: [
            {
              timestap: '2025-01-01T10:00:00Z',
              user_id: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
              action: 'CREATE',
              fields: ['name', 'type'],
            },
          ],
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve assets',
        },
      ],
    },
  },
};
