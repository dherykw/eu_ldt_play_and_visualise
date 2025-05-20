import { FastifySchema } from 'fastify';

export const MunicipalitySchema: FastifySchema = {
  tags: ['Municipality'],
  summary: 'Municipality management',
  description: 'Schema for managing municipality',

  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the municipality',
      },
      region: {
        type: 'string',
        minLength: 1,
        description: 'Region of the municipality',
      },
      minLatitude: {
        type: 'string',
        minLength: 1,
        description: 'Minimun latitude of the municipality',
      },
      minLongitude: {
        type: 'string',
        minLength: 1,
        description: 'Minimun longitude of the municipality',
      },
      maxLatitude: {
        type: 'string',
        minLength: 1,
        description: 'Maximum latitude of the municipality',
      },
      maxLongitude: {
        type: 'string',
        minLength: 1,
        description: 'Maximun longitude of the municipality',
      },
      dataSources: {
        type: 'array',
        items: {
          type: 'string',
          format: 'uuid',
        },
        description: 'List of datasources IDs',
      },
    },
    required: [
      'name',
      'region',
      'minLatitude',
      'minLongitude',
      'maxLatitude',
      'maxLongitude',
      'dataSources',
    ],
  },
  response: {
    201: {
      type: 'object',
      description: 'Municipality information',
      properties: {
        success: {
          type: 'boolean',
        },
        data: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            name: { type: 'string' },
            region: { type: 'string' },
            minLatitude: { type: 'float' },
            maxLatitude: { type: 'float' },
            minLongitude: { type: 'float' },
            maxLongitude: { type: 'float' },
            dataSources: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: {
                    type: 'string',
                    format: 'uuid',
                  },
                  name: {
                    type: 'string',
                  },
                },
              },
            },
          },
        },
      },
      required: ['success', 'data'],
    },
    400: {
      type: 'object',
      properties: {
        error: {
          type: 'string',
        },
        details: {
          type: 'string',
        },
      },
      required: ['error', 'details'],
    },
    404: {
      type: 'object',
      properties: {
        error: {
          type: 'string',
        },
      },
      required: ['error'],
    },
    500: {
      type: 'object',
      properties: {
        error: {
          type: 'string',
        },
        details: {
          type: 'string',
        },
      },
      required: ['error', 'details'],
    },
  },
};
