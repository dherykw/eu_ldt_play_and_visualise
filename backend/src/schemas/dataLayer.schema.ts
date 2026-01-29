// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';

export const configurationSchema = {
  type: 'object',
  additionalProperties: { type: 'string' },
  description: 'Configuration object for the data layer',
  maxProperties: 250,
};

export const dataTypeSchema = {
  type: 'string',
  enum: ['BASE', 'STATIC', 'SCHEDULED', 'REAL_TIME'],
  description: 'Type of the data layer',
};

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
};

export const dataLayerItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid', description: 'ID of the data layer' },
    name: {
      type: 'string',
      maxLength: 50,
      description: 'Name of the data layer',
    },
    owner: { type: 'string', format: 'uuid', description: 'Owner ID' },
    dataSource: {
      id: {
        type: 'string',
        format: 'uuid',
        description: 'Data source ID',
      },
      name: {
        type: 'string',
        description: 'Name of the data source',
      },
    },
    type: dataTypeSchema,
    configuration: configurationSchema,
  },
};

export const listDataLayerSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'List all data layers',
  description: 'Retrieves a list of all data layers',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'array',
      items: {
        ...dataLayerItemSchema,
        properties: {
          ...dataLayerItemSchema.properties,
          plotsCount: {
            type: 'integer',
            description: 'Number of plots associated with the data layer',
          },
        },
      },
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Data',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          dataSource: {
            id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
            name: 'EU LDT Platform',
          },
          type: 'REAL_TIME',
          configuration: {
            updateInterval: '30',
            dataFormat: 'json',
          },
          plotsCount: 3,
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid filter format' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve data layers',
        },
      ],
    },
  },
};

export const createDataLayerSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'Create a new data layer',
  description: 'Creates a new data layer with the specified details',
  body: {
    type: 'object',
    required: ['name', 'dataSource', 'type', 'configuration'],
    properties: {
      name: {
        type: 'string',
        maxLength: 50,
        minLength: 1,
        description: 'Name of the data layer',
      },
      dataSource: {
        type: 'string',
        format: 'uuid',
        description: 'Data source ID',
      },
      type: dataTypeSchema,
      configuration: configurationSchema,
    },
  },
  response: {
    201: {
      ...dataLayerItemSchema,
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Data',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          dataSource: {
            id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
            name: 'EU LDT Platform',
          },
          type: 'REAL_TIME',
          configuration: {
            updateInterval: '30',
            dataFormat: 'json',
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Validation error',
          details: 'Invalid data layer configuration',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to create data layer',
        },
      ],
    },
  },
};

export const getDataLayerByIdSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'Get data layer by ID',
  description: 'Retrieves a single data layer by its unique identifier',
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
      ...dataLayerItemSchema,
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Data',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          dataSource: {
            id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
            name: 'EU LDT Platform',
          },
          type: 'REAL_TIME',
          configuration: {
            updateInterval: '30',
            dataFormat: 'json',
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        { error: 'Bad request', details: 'Invalid data layer ID format' },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve data layer',
        },
      ],
    },
  },
};

export const updateDataLayerSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'Update an existing data layer',
  description:
    'Updates a data layer identified by its unique ID with the provided details',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer to update',
      },
    },
    required: ['dataLayerId'],
  },
  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        maxLength: 50,
        minLength: 1,
        description: 'Name of the data layer',
      },
      dataSource: {
        type: 'string',
        format: 'uuid',
        description: 'Data source ID',
      },
      type: dataTypeSchema,
      configuration: configurationSchema,
    },
  },
  response: {
    200: {
      ...dataLayerItemSchema,
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Data Updated',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          dataSource: {
            id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
            name: 'EU LDT Platform',
          },
          type: 'SCHEDULED',
          configuration: {
            updateInterval: '60',
            dataFormat: 'json',
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        { error: 'Validation error', details: 'Invalid update parameters' },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to update data layer',
        },
      ],
    },
  },
};

export const deleteDataLayerSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'Delete a data layer',
  description: 'Deletes a data layer identified by its unique ID',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer to delete',
      },
    },
    required: ['dataLayerId'],
  },
  response: {
    204: {
      type: 'null',
      description: 'Data layer deleted successfully',
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Cannot delete data layer',
          details: 'Data layer has active dependencies',
          dependencies: {
            maps: ['map-id-1'],
            plots: ['plot-id-1', 'plot-id-2'],
          },
        },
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
          details: 'Failed to delete data layer',
        },
      ],
    },
  },
};

export const getDataLayerByNameSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'Get data layer by name',
  description:
    'Returns a specific DataLayer source by searching for its name, ignoring case and accents',
  params: {
    type: 'object',
    required: ['name'],
    properties: {
      name: {
        type: 'string',
        maxLength: 50,
        minLength: 1,
        description: 'Name of the data layer',
      },
    },
  },
  response: {
    200: {
      type: 'array',
      items: dataLayerItemSchema,
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Data',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          dataSource: {
            id: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
            name: 'EU LDT Platform',
          },
          type: 'REAL_TIME',
          configuration: {
            updateInterval: '30',
            dataFormat: 'json',
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid name parameter' }],
    },
    404: {
      type: 'array',
      items: dataLayerItemSchema,
      description: 'Returns empty array when no data layer is found',
      example: [[]],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to search data layer',
        },
      ],
    },
  },
};

export const checkDataLayerDependenciesResponseSchema = {
  type: 'object',
  properties: {
    hasDependencies: {
      type: 'boolean',
      description: 'Whether the data layer has dependencies',
    },
    dependencies: {
      type: 'object',
      nullable: true,
      additionalProperties: true,
      description:
        'Data layer dependencies information including maps and plots',
    },
  },
  required: ['hasDependencies', 'dependencies'],
};

export const checkDataLayerDependenciesSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'Check data layer dependencies',
  description:
    'Checks if a data layer has dependencies (maps and plots associated with it)',
  response: {
    200: {
      ...checkDataLayerDependenciesResponseSchema,
      example: [
        {
          hasDependencies: true,
          dependencies: {
            maps: [
              {
                id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
                name: 'City Traffic Map',
              },
            ],
            plots: [
              {
                id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
                name: 'Traffic Flow Chart',
              },
            ],
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid data layer ID' }],
    },
    401: {
      type: 'object',
      additionalProperties: true,
      example: [{ error: 'Authentication required' }],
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
          details: 'Failed to check dependencies',
        },
      ],
    },
  },
};
