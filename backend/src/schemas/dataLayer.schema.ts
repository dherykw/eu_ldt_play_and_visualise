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
import { commonErrorExamples, dataLayerExample } from './common-examples.js';
import {
  paginationSchema,
  selectArrayResponseSchema,
  selectPaginatedResponseSchema,
} from './common-schemas.js';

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
      type: 'object',
      properties: {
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
    },
    type: dataTypeSchema,
    configuration: configurationSchema,
  },
};

const dataLayerItemWithPlotsSchema = {
  ...dataLayerItemSchema,
  properties: {
    ...dataLayerItemSchema.properties,
    plotsCount: {
      type: 'integer',
      description: 'Number of plots associated with the data layer',
    },
  },
};

export const listDataLayerSchema: FastifySchema = {
  tags: ['DataLayers'],
  summary: 'List all data layers',
  description:
    'Retrieves a list of all data layers.\n\n' +
    '**Response formats:**\n' +
    '- Default: Returns array directly `[{...}]`\n' +
    '- With `page`/`pageSize`: Returns `{ data: [{...}], pagination: {...} }`\n' +
    '- With `select=true` (no pagination): Returns `[{ id, name }]`\n' +
    '- With `select=true` + pagination: Returns `{ data: [{ id, name }], pagination: {...} }`',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
      page: { type: 'string', description: 'Page number (optional)' },
      pageSize: {
        type: 'string',
        description: 'Items per page (optional, max 50)',
      },
      select: {
        type: 'string',
        enum: ['true', 'false'],
        description: 'Return only id and name fields (optional)',
      },
    },
  },
  response: {
    200: {
      oneOf: [
        {
          type: 'array',
          items: dataLayerItemWithPlotsSchema,
          example: [
            {
              ...dataLayerExample,
              plotsCount: 3,
            },
          ],
        },
        {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: dataLayerItemWithPlotsSchema,
            },
            pagination: paginationSchema,
          },
          required: ['data', 'pagination'],
          example: {
            data: [
              {
                ...dataLayerExample,
                plotsCount: 3,
              },
            ],
            pagination: {
              total: 1,
              page: 1,
              pageSize: 10,
              totalPages: 1,
            },
          },
        },
        selectArrayResponseSchema,
        selectPaginatedResponseSchema,
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.badRequest],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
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
      example: [dataLayerExample],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.validation],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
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
      example: [dataLayerExample],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.badRequest],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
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
          ...dataLayerExample,
          name: 'Traffic Flow Data Updated',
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
      example: [commonErrorExamples.validation],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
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
      example: [commonErrorExamples.notFound],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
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
      example: [dataLayerExample],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.badRequest],
    },
    404: {
      type: 'array',
      items: dataLayerItemSchema,
      description: 'Returns empty array when no data layer is found',
      example: [[]],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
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
      example: [commonErrorExamples.badRequest],
    },
    401: {
      type: 'object',
      additionalProperties: true,
      example: [commonErrorExamples.unauthorized],
    },
    404: {
      ...errorResponseSchema,
      example: [commonErrorExamples.notFound],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
    },
  },
};
