import { FastifySchema } from 'fastify';

export const DataSourceSchema: FastifySchema = {
  tags: ['DataSource'],
  summary: 'DataSource management',
  description: 'Schema for managing data sources',

  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the datasource'
      },
      municipalities: {
        type: 'array',
        items: {
          type: 'string',
          format: 'uuid'
        },
        description: 'List of municipality IDs'
      },
      dataLayers: {
        type: 'array',
        items: {
          type: 'string',
          format: 'uuid'
        },
        description: 'List of data layer IDs'
      },
      description: {
        type: 'string',
        description: 'Optional description'
      },
      type: {
        type: 'string',
        enum: ['SQL', 'API', 'CSV', 'EXCEL', 'DATABASE'],
        description: 'Type of datasource'
      },
      connection: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            format: 'uri',
            description: 'Connection URL'
          },
          username: {
            type: 'string',
            description: 'Connection username'
          },
          password: {
            type: 'string',
            description: 'Connection password'
          }
        },
        required: ['url']
      }
    },
    required: ['name', 'type', 'connection']
  },

  response: {
    200: {
      type: 'object',
      properties: {
        success: {
          type: 'boolean'
        },
        data: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            name: {
              type: 'string'
            },
            municipalities: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: {
                    type: 'string',
                    format: 'uuid'
                  },
                  name: {
                    type: 'string'
                  }
                }
              }
            },
            dataLayers: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: {
                    type: 'string',
                    format: 'uuid'
                  },
                  name: {
                    type: 'string'
                  }
                }
              }
            }
          }
        }
      },
      required: ['success', 'data']
    },
    400: {
      type: 'object',
      properties: {
        error: {
          type: 'string'
        },
        details: {
          type: 'string'
        }
      },
      required: ['error', 'details']
    },
    404: {
      type: 'object',
      properties: {
        error: {
          type: 'string'
        }
      },
      required: ['error']
    },
    500: {
      type: 'object',
      properties: {
        error: {
          type: 'string'
        },
        details: {
          type: 'string'
        }
      },
      required: ['error', 'details']
    }
  }
};