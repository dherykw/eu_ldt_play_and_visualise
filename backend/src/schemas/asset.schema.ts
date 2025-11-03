// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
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
    200: assetItemSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    200: listAssetsItems,
    500: errorResponseSchema,
  },
};
