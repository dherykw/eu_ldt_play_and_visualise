// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';

export const sourceConfigurationSchema = {
  type: 'object',
  required: ['type', 'url'],
  properties: {
    type: {
      type: 'string',
      enum: [
        'EU_LDT_DATA_PLATFORM',
        'EU_LDT_USE_CASES_&_SCENARIOS',
        'EXTERNAL',
      ],
      description: 'Type of the data source',
    },
    url: {
      type: 'string',
      format: 'uri',
      description: 'URL of the data source',
    },
    headers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['key', 'value'],
      },
      description: 'Headers for the data source',
      nullable: true,
    },
  },
};

export const securityConfigurationSchema = {
  type: 'object',
  required: ['type'],
  properties: {
    type: {
      type: 'string',
      enum: ['EU_LDT_IDENTITY_MANAGEMENT', 'EXTERNAL_OAUTH2', 'OTHER'],
      description: 'Type of security configuration',
    },
    authServer: {
      type: 'string',
      format: 'uri',
      description: 'URL of the authentication server',
      nullable: true,
    },
    clientId: {
      type: 'string',
      description: 'Client ID for authentication',
      nullable: true,
    },
    clientSecret: {
      type: 'string',
      description: 'Client secret for authentication',
      nullable: true,
    },
    headers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['key', 'value'],
      },
      description: 'Headers for the security configuration',
      nullable: true,
    },
  },
  allOf: [
    {
      anyOf: [
        {
          properties: {
            type: {
              not: {
                const: 'EXTERNAL_OAUTH2',
              },
            },
          },
        },
        {
          required: ['authServer', 'clientId', 'clientSecret'],
        },
      ],
    },
  ],
};

export const securityConfigurationExample = {
  type: 'EU_LDT_DATA_PLATFORM',
  authServer: null,
  clientId: null,
  clientSecret: null,
  headers: [],
};

export const dataSourceItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string' },
    sourceConfiguration: sourceConfigurationSchema,
    securityConfiguration: {
      ...securityConfigurationSchema,
      example: securityConfigurationExample,
    },
  },
};

export const listResponseSchema = {
  type: 'array',
  items: dataSourceItemSchema,
  example: [
    {
      id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
      name: 'EU LDT Platform',
      sourceConfiguration: {
        type: 'EU_LDT_DATA_PLATFORM',
        url: 'https://data.platform.eu',
        headers: [],
      },
      securityConfiguration: {
        type: 'EU_LDT_DATA_PLATFORM',
        authServer: null,
        clientId: null,
        clientSecret: null,
        headers: [],
      },
    },
  ],
};

export const singleResponseSchema = dataSourceItemSchema;

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
  example: {
    error: 'Invalid request data',
    details: 'The provided data does not match the required schema',
  },
};

export const unauthorizedResponseSchema = {
  description: 'Unauthorized',
  type: 'object',
  properties: {
    error: { type: 'string' },
  },
  example: {
    error: 'Unauthorized access',
  },
};

export const deleteDataSourceSchema = {
  tags: ['DataSources'],
  summary: 'Delete a data source',
  description: 'Deletes a data source by its ID',
  params: {
    type: 'object',
    properties: {
      dataSourceId: { type: 'string', format: 'uuid' },
    },
    required: ['dataSourceId'],
  },
  response: {
    204: {
      type: 'null',
      description: 'Data source deleted successfully',
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        details: { type: 'string' },
        dependencies: {
          type: 'object',
          additionalProperties: true,
        },
      },
      required: ['error'],
      example: {
        error: 'Cannot delete data source',
        details: 'Data source has active dependencies',
        dependencies: { dataLayers: ['layer1', 'layer2'] },
      },
    },
    401: {
      ...unauthorizedResponseSchema,
      example: { error: 'Authentication required' },
    },
    404: {
      ...errorResponseSchema,
      example: { error: 'Not found', details: 'Data source not found' },
    },
    500: {
      ...errorResponseSchema,
      example: {
        error: 'Internal server error',
        details: 'Failed to delete data source',
      },
    },
  },
} as const;

export const DataSourceSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Data Source management',
  description: 'Schema for managing data sources',
  body: {
    type: 'object',
    required: ['name', 'sourceConfiguration', 'securityConfiguration'],
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the data source',
      },
      sourceConfiguration: sourceConfigurationSchema,
      securityConfiguration: securityConfigurationSchema,
    },
  },
  response: {
    201: {
      ...singleResponseSchema,
      example: [
        {
          id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
          name: 'EU LDT Platform',
          sourceConfiguration: {
            type: 'EU_LDT_DATA_PLATFORM',
            url: 'https://data.platform.eu',
            headers: [],
          },
          securityConfiguration: {
            type: 'EU_LDT_IDENTITY_MANAGEMENT',
            authServer: null,
            clientId: null,
            clientSecret: null,
            headers: [],
          },
        },
      ],
    },
    200: {
      ...listResponseSchema,
      example: [
        {
          id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
          name: 'EU LDT Platform',
          sourceConfiguration: {
            type: 'EU_LDT_DATA_PLATFORM',
            url: 'https://data.platform.eu',
            headers: [],
          },
          securityConfiguration: {
            type: 'EU_LDT_IDENTITY_MANAGEMENT',
            authServer: null,
            clientId: null,
            clientSecret: null,
            headers: [],
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: {
        error: 'Validation error',
        details: 'Invalid source configuration',
      },
    },
    401: {
      ...unauthorizedResponseSchema,
      example: { error: 'Authentication required' },
    },
    404: {
      ...errorResponseSchema,
      example: { error: 'Not found', details: 'Resource not found' },
    },
    500: {
      ...errorResponseSchema,
      example: {
        error: 'Internal server error',
        details: 'Failed to process data source',
      },
    },
  },
};

export const getDataSourceSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Get data source by ID',
  description: 'Returns a single data source by its ID',
  params: {
    type: 'object',
    required: ['dataSourceId'],
    properties: {
      dataSourceId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data source to retrieve',
      },
    },
  },
  response: {
    200: {
      ...singleResponseSchema,
      example: [
        {
          id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
          name: 'EU LDT Platform',
          sourceConfiguration: {
            type: 'EU_LDT_DATA_PLATFORM',
            url: 'https://data.platform.eu',
            headers: [],
          },
          securityConfiguration: {
            type: 'EU_LDT_IDENTITY_MANAGEMENT',
            authServer: null,
            clientId: null,
            clientSecret: null,
            headers: [],
          },
        },
      ],
    },
    401: {
      ...unauthorizedResponseSchema,
      example: { error: 'Authentication required' },
    },
    404: {
      ...errorResponseSchema,
      example: { error: 'Not found', details: 'Data source not found' },
    },
    500: {
      ...errorResponseSchema,
      example: {
        error: 'Internal server error',
        details: 'Failed to retrieve data source',
      },
    },
  },
};

export const getDataSourceByNameSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Get a data source by name',
  description:
    'Returns a specific data source by searching for its name, ignoring case and accents',
  params: {
    type: 'object',
    required: ['name'],
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the data source to search for',
      },
    },
  },
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
        },
        required: ['id', 'name'],
      },
      example: [
        {
          id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
          name: 'EU LDT Platform',
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: {
        error: 'Bad request',
        details: 'Invalid name parameter',
      },
    },
    401: {
      ...unauthorizedResponseSchema,
      example: { error: 'Authentication required' },
    },
    500: {
      ...errorResponseSchema,
      example: {
        error: 'Internal server error',
        details: 'Failed to search data source',
      },
    },
  },
};

export const updateDataSourceSchema: FastifySchema = {
  tags: ['DataSources'],
  summary: 'Update a data source',
  description: 'Updates an existing data source by its ID',
  params: {
    type: 'object',
    required: ['dataSourceId'],
    properties: {
      dataSourceId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data source to update',
      },
    },
  },
  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        description: 'Name of the data source',
      },
      sourceConfiguration: sourceConfigurationSchema,
      securityConfiguration: securityConfigurationSchema,
    },
  },
  response: {
    200: {
      ...singleResponseSchema,
      example: [
        {
          id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
          name: 'EU LDT Platform Updated',
          sourceConfiguration: {
            type: 'EU_LDT_DATA_PLATFORM',
            url: 'https://data.platform.eu',
            headers: [],
          },
          securityConfiguration: {
            type: 'EU_LDT_IDENTITY_MANAGEMENT',
            authServer: null,
            clientId: null,
            clientSecret: null,
            headers: [],
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: {
        error: 'Validation error',
        details: 'Invalid configuration',
      },
    },
    401: {
      ...unauthorizedResponseSchema,
      example: { error: 'Authentication required' },
    },
    404: {
      ...errorResponseSchema,
      example: { error: 'Not found', details: 'Data source not found' },
    },
    500: {
      ...errorResponseSchema,
      example: {
        error: 'Internal server error',
        details: 'Failed to update data source',
      },
    },
  },
};

export const checkDataSourceDependenciesResponseSchema = {
  type: 'object',
  properties: {
    hasDependencies: {
      type: 'boolean',
      description: 'Whether the data source has dependencies',
    },
    dependencies: {
      type: 'object',
      nullable: true,
      additionalProperties: true,
      description:
        'Data source dependencies information including data layers, maps, and plots',
    },
  },
  required: ['hasDependencies', 'dependencies'],
  example: [
    {
      hasDependencies: true,
      dependencies: {
        dataLayers: [
          {
            id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
            name: 'Traffic Flow Data',
          },
        ],
      },
    },
  ],
};
