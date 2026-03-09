// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';
import {
  commonErrorExamples,
  commonForbiddenExamples,
} from './common-examples.js';
import {
  paginationSchema,
  selectArrayResponseSchema,
  selectPaginatedResponseSchema,
} from './common-schemas.js';

export const plotItemSchema = {
  type: 'object',
  properties: {
    id: {
      type: 'string',
      format: 'uuid',
      description: 'Unique identifier for the plot',
    },
    name: {
      type: 'string',
      description: 'Name of the plot',
    },
    owner: {
      type: 'string',
      description: 'Owner of the plot',
    },
    plotType: {
      type: 'string',
      enum: [
        'BAR_DIAGRAM',
        'PIE_CHART',
        'HISTOGRAM',
        'SCATTERPLOT',
        'TIME_SERIES_PLOT',
      ],
      description: 'Type of plot',
    },
    configuration: {
      type: 'object',
      additionalProperties: true,
      description: 'Configuration settings for the plot',
    },
  },
};

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
};

export const createPlotSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Create a new plot for a data layer',
  description: 'Creates a new plot associated with a specific data layer.',
  body: {
    type: 'object',
    required: ['name', 'plotType', 'configuration'],
    properties: {
      name: {
        type: 'string',
        maxLength: 50,
        minLength: 1,
        description: 'Name of the plot',
      },
      plotType: {
        type: 'string',
        enum: [
          'BAR_DIAGRAM',
          'PIE_CHART',
          'HISTOGRAM',
          'SCATTERPLOT',
          'TIME_SERIES_PLOT',
        ],
        description: 'Type of plot to create',
      },
      configuration: {
        type: 'object',
        additionalProperties: true,
        description: 'Configuration settings for the plot',
      },
    },
  },
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer to associate with the plot',
      },
    },
    required: ['dataLayerId'],
  },
  response: {
    201: {
      ...plotItemSchema,
      example: [
        {
          id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Chart',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          plotType: 'TIME_SERIES_PLOT',
          configuration: {
            xAxis: 'timestamp',
            yAxis: 'vehicle_count',
            color: '#3366cc',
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

export const listPlotsSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'List all plots for a data layer',
  description:
    'Retrieves all plots associated with a specific data layer.\n\n' +
    '**Response formats:**\n' +
    '- Default: Returns array directly `[{...}]`\n' +
    '- With `page`/`pageSize`: Returns `{ data: [{...}], pagination: {...} }`\n' +
    '- With `select=true` (no pagination): Returns `[{ id, name }]`\n' +
    '- With `select=true` + pagination: Returns `{ data: [{ id, name }], pagination: {...} }`',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer to retrieve plots for',
      },
    },
    required: ['dataLayerId'],
  },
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
          items: plotItemSchema,
          example: [
            {
              id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
              name: 'Traffic Flow Chart',
              owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
              plotType: 'TIME_SERIES_PLOT',
              configuration: {
                xAxis: 'timestamp',
                yAxis: 'vehicle_count',
                color: '#3366cc',
              },
            },
          ],
        },
        {
          type: 'object',
          properties: {
            data: { type: 'array', items: plotItemSchema },
            pagination: paginationSchema,
          },
          required: ['data', 'pagination'],
          example: {
            data: [
              {
                id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
                name: 'Traffic Flow Chart',
                owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
                plotType: 'TIME_SERIES_PLOT',
                configuration: {
                  xAxis: 'timestamp',
                  yAxis: 'vehicle_count',
                  color: '#3366cc',
                },
              },
            ],
            pagination: { total: 1, page: 1, pageSize: 10, totalPages: 1 },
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

export const listPlotByIdSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Get a plot by ID',
  description: 'Retrieves a specific plot by its unique identifier.',
  params: {
    type: 'object',
    properties: {
      plotId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the plot to retrieve',
      },
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer associated with the plot',
      },
    },
    required: ['plotId', 'dataLayerId'],
  },
  response: {
    200: {
      ...plotItemSchema,
      example: [
        {
          id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Chart',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          plotType: 'TIME_SERIES_PLOT',
          configuration: {
            xAxis: 'timestamp',
            yAxis: 'vehicle_count',
            color: '#3366cc',
          },
        },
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

export const findPlotByNameSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Find a plot by name',
  description: 'Retrieves a plot by its name within a specific data layer.',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer to search in',
      },
      plotName: {
        type: 'string',
        description: 'Name of the plot to find',
      },
    },
    required: ['dataLayerId', 'plotName'],
  },
  response: {
    200: {
      type: 'array',
      items: plotItemSchema,
      example: [
        [
          {
            id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
            name: 'Traffic Flow Chart',
            owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
            plotType: 'TIME_SERIES_PLOT',
            configuration: {
              xAxis: 'timestamp',
              yAxis: 'vehicle_count',
            },
          },
        ],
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

export const updatePlotSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Update a plot by ID',
  description:
    'Updates the details of a specific plot of a specific dataLayer identified by its ID.',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer associated with the plot',
      },
      plotId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the plot to update',
      },
    },
    required: ['dataLayerId', 'plotId'],
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', maxLength: 50, minLength: 1 },
      plotType: {
        type: 'string',
        enum: [
          'BAR_DIAGRAM',
          'PIE_CHART',
          'HISTOGRAM',
          'SCATTERPLOT',
          'TIME_SERIES_PLOT',
        ],
      },
      configuration: {
        type: 'object',
        additionalProperties: true,
      },
    },
    required: ['name', 'plotType', 'configuration'],
  },
  response: {
    200: {
      ...plotItemSchema,
      example: [
        {
          id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Chart Updated',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          plotType: 'BAR_DIAGRAM',
          configuration: {
            xAxis: 'hour',
            yAxis: 'vehicle_count',
            color: '#ff6600',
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

export const deletePlotSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Delete a plot by ID',
  description: 'Deletes a specific plot related with a specific data layer.',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer associated with the plot',
      },
      plotId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the plot to delete',
      },
    },
    required: ['dataLayerId', 'plotId'],
  },
  response: {
    204: {},
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Cannot delete plot',
          details: 'Plot has active dependencies',
          dependencies: {
            maps: ['map-id-1'],
          },
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
    },
  },
};

export const exportPlotDataSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Export plot data',
  description: 'Exports the data of a specific plot in the desired format.',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer associated with the plot',
      },
      plotId: {
        type: 'string',
        description: 'ID of the plot to export',
      },
    },
    required: ['dataLayerId', 'plotId'],
  },
  querystring: {
    type: 'object',
    properties: {
      format: {
        type: 'string',
        enum: ['csv', 'json', 'xml'],
        description: 'Desired export format',
      },
    },
    required: ['format'],
  },
  response: {
    200: {
      description: 'Plot data exported successfully',
      type: 'string',
      produces: ['text/csv', 'application/json', 'application/xml'],
      example: [
        'timestamp,vehicle_count\n2025-01-01T00:00:00Z,150\n2025-01-01T01:00:00Z,120',
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.badRequest],
    },
    403: {
      ...errorResponseSchema,
      example: [commonForbiddenExamples.exportPlot],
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

export const exportPlotImageSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Export plot as image',
  description: 'Exports a plot as an image in PNG format.',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer associated with the plot',
      },
      plotId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the plot to export',
      },
    },
    required: ['dataLayerId', 'plotId'],
  },
  querystring: {
    type: 'object',
    properties: {
      format: {
        type: 'string',
        enum: ['jpeg', 'png', 'svg'],
        description: 'Desired export format',
      },
      width: {
        type: 'number',
        minimum: 100,
        maximum: 4000,
        description: 'Width of the exported image in pixels',
      },
      height: {
        type: 'number',
        minimum: 100,
        maximum: 4000,
        description: 'Height of the exported image in pixels',
      },
    },
    required: ['format'],
  },
  response: {
    200: {
      description: 'Plot image exported successfully',
      type: 'string',
      format: 'binary',
      example: ['<binary image data>'],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.badRequest],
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

export const checkPlotDependenciesResponseSchema = {
  type: 'object',
  properties: {
    hasDependencies: {
      type: 'boolean',
      description: 'Whether the plot has dependencies',
    },
    dependencies: {
      type: 'object',
      nullable: true,
      additionalProperties: true,
      description: 'Plot dependencies information including associated maps',
    },
  },
  required: ['hasDependencies', 'dependencies'],
};

export const checkPlotDependenciesSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Check plot dependencies',
  description: 'Checks if a plot has dependencies (maps associated with it)',
  params: {
    type: 'object',
    properties: {
      dataLayerId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the data layer',
      },
      plotId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the plot',
      },
    },
    required: ['dataLayerId', 'plotId'],
  },
  response: {
    200: {
      ...checkPlotDependenciesResponseSchema,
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
