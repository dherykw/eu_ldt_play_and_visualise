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
  description: 'Retrieves data and features for a given data layer ID.',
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
        enum: ['geo', 'base'],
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
        features: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of features or columns',
        },
        errors: {
          type: 'array',
          items: { type: 'string' },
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
