// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { FastifySchema } from 'fastify';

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
    associationType: {
      type: 'string',
      enum: ['ELEMENT', 'LAYER', 'SCENARIO'],
      description: 'Type of association for the plot',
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
    required: ['name', 'associationType', 'plotType', 'configuration'],
    properties: {
      name: {
        type: 'string',
        maxLength: 50,
        minLength: 1,
        description: 'Name of the plot',
      },
      associationType: {
        type: 'string',
        enum: ['ELEMENT', 'LAYER', 'SCENARIO'],
        description: 'Type of association for the plot',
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
    201: plotItemSchema,
    400: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const listPlotsSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'List all plots for a data layer',
  description: 'Retrieves all plots associated with a specific data layer.',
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
    },
  },
  response: {
    200: {
      type: 'array',
      items: plotItemSchema,
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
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
    200: plotItemSchema,
    400: errorResponseSchema,
    500: errorResponseSchema,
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
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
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
      associationType: {
        type: 'string',
        enum: ['ELEMENT', 'LAYER', 'SCENARIO'],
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
      },
      configuration: {
        type: 'object',
        additionalProperties: true,
      },
    },
    required: ['name', 'associationType', 'plotType', 'configuration'],
  },
  response: {
    200: plotItemSchema,
    400: errorResponseSchema,
    500: errorResponseSchema,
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
    400: errorResponseSchema,
    500: errorResponseSchema,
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
    },
    400: errorResponseSchema,
    403: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    },
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    200: checkPlotDependenciesResponseSchema,
    400: errorResponseSchema,
    401: { type: 'object', additionalProperties: true },
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};
