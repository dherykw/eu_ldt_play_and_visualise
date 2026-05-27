// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';
import { errorResponse403, standardPublicErrors } from './common-schemas.js';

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
      bid: {
        type: 'string',
        description: 'Batch execution ID for batch data layers',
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
        attribution: {
          type: 'string',
          description: 'Attribution text for the data source',
          nullable: true,
        },
        batch: {
          type: 'object',
          description: 'Batch execution information',
          nullable: true,
          properties: {
            parameters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  type: { type: 'string' },
                  unit: { type: 'string' },
                  values: { type: 'array', items: { type: 'string' } },
                },
              },
            },
            executions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  parameters: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        value: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      required: ['data', 'properties', 'errors', 'bounds'],
      example: 
        {
          data: [
            { id: 1, location: 'Barcelona', traffic: 'high' },
            { id: 2, location: 'Madrid', traffic: 'medium' },
          ],
          properties: ['id', 'location', 'traffic'],
          errors: [],
          bounds: [2.05, 41.32, 2.23, 41.47],
        },
    },
    ...standardPublicErrors,
    ...errorResponse403,
  },
};
