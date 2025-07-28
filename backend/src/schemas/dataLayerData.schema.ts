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
  description:
    'Retrieves data (properties and GeoJSON features) for a given data layer ID.',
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
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { type: 'object' },
          description: 'Array of data layer properties',
        },
        features: {
          type: 'array',
          items: { type: 'object' }, // GeoJSON Feature objects
          description: 'Array of GeoJSON features',
        },
        errors: {
          type: 'array',
          items: { type: 'object' }, // Or a more specific error schema
          description:
            'Array of errors encountered during data retrieval/processing',
        },
      },
      required: ['data', 'features', 'errors'],
    },
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};
