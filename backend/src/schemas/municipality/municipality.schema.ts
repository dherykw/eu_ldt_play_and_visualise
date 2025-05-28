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
      geographicalBoundary: {
        type: 'object',
        required: [
          'minLatitude',
          'minLongitude',
          'maxLatitude',
          'maxLongitude',
        ],
        properties: {
          minLatitude: {
            type: 'number',
            description: 'Minimun latitude of the municipality',
          },
          minLongitude: {
            type: 'number',
            description: 'Minimun longitude of the municipality',
          },
          maxLatitude: {
            type: 'number',
            description: 'Maximum latitude of the municipality',
          },
          maxLongitude: {
            type: 'number',
            description: 'Maximun longitude of the municipality',
          },
        },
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
    required: ['name', 'region', 'geographicalBoundary', 'dataSources'],
  },
  response: {
    200: {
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
            geographicalBoundary: {
              type: 'object',
              properties: {
                minLatitude: { type: 'number' },
                minLongitude: { type: 'number' },
                maxLatitude: { type: 'number' },
                maxLongitude: { type: 'number' },
              },
            },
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
