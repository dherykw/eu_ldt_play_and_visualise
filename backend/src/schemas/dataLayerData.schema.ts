// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
    message: { type: 'string' },
  },
  required: ['error'],
};

export const getDataLayerDataSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'Get data for a specific data layer',
  description: 'Retrieves data for a given data layer ID.',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer',
      },
    },
    required: ['dataLayerId'],
  },
  querystring: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: ['geo', 'base', 'plot'],
        description: 'Type of data layer data to retrieve',
      },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          // If type is included we'll not get a response
          // type: ['object', 'array', 'string', 'number', 'boolean', 'null'],
          description: 'Raw data received from the external API',
        },
        properties: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of properties or columns',
        },
        errors: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Array of errors encountered during data retrieval/processing',
        },
        bounds: {
          type: 'array',
          items: { type: 'number' },
          minItems: 4,
          maxItems: 4,
          description:
            'Bounding box of the geographical data [minX, minY, maxX, maxY]',
          nullable: true,
        },
      },
      required: ['data', 'properties', 'errors', 'bounds'],
      example: [
        {
          data: [
            { id: 1, location: 'Barcelona', traffic: 'high' },
            { id: 2, location: 'Madrid', traffic: 'medium' },
          ],
          properties: ['id', 'location', 'traffic'],
          errors: [],
          bounds: [2.05, 41.32, 2.23, 41.47],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        { error: 'Bad request', details: 'Invalid data layer ID format' },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Data layer not found' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve data layer data',
        },
      ],
    },
  },
};
