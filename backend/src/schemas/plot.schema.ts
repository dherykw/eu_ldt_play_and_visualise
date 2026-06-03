// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';
import { selectItemExample } from './common-examples.js';
import {
  errorResponse403,
  errorResponse409,
  listAllDescription,
  paginationSchema,
  publishBodySchema,
  publishQuerystringSchema,
  publishResponseSchema,
  selectArrayResponseSchema,
  selectItemSchema,
  selectPaginatedResponseSchema,
  standardErrors,
  standardErrorsByName,
  standardPublicErrors,
} from './common-schemas.js';

const barDiagramConfigSchema = {
  type: 'object',
  required: ['categories', 'values', 'barStyle', 'xAxisTitle', 'yAxisTitle'],
  properties: {
    categories: {
      type: 'string',
      minLength: 1,
      description: 'Column name for X-axis categories',
    },
    values: {
      oneOf: [
        { type: 'string', minLength: 1 },
        { type: 'array', items: { type: 'string' }, minItems: 2 },
      ],
      description:
        'Column name(s) for Y-axis values (single value or JSON array)',
    },
    barStyle: {
      type: 'string',
      enum: ['VERTICAL', 'HORIZONTAL'],
      description: 'Bar direction',
    },
    xAxisTitle: { type: 'string', minLength: 1, description: 'X-axis label' },
    yAxisTitle: { type: 'string', minLength: 1, description: 'Y-axis label' },
    hasBatch: { type: 'string', enum: ['true', 'false'] },
  },
  additionalProperties: false,
};

const pieChartConfigSchema = {
  type: 'object',
  required: ['categories', 'values'],
  properties: {
    categories: {
      type: 'string',
      minLength: 1,
      description: 'Column for pie segments',
    },
    values: {
      type: 'string',
      minLength: 1,
      description: 'Numeric column for segment sizes',
    },
    hasBatch: { type: 'string', enum: ['true', 'false'] },
  },
  additionalProperties: false,
};

const histogramConfigSchema = {
  type: 'object',
  required: [
    'values',
    'frequencyType',
    'histogramStyle',
    'xAxisTitle',
    'yAxisTitle',
  ],
  properties: {
    values: {
      type: 'string',
      minLength: 1,
      description: 'Numeric column for histogram distribution',
    },
    frequencyType: {
      type: 'string',
      enum: ['ABSOLUTE', 'RELATIVE'],
      description: 'Frequency mode',
    },
    histogramStyle: {
      type: 'string',
      enum: ['VERTICAL', 'HORIZONTAL'],
      description: 'Histogram direction',
    },
    interval: {
      type: 'string',
      pattern: String.raw`^$|^([1-9][0-9]?|100)$`,
      description: 'Number of bins (1-100)',
    },
    minValue: {
      type: 'string',
      pattern: String.raw`^$|^-?\d+(\.\d+)?$`,
      description: 'Minimum value for range',
    },
    maxValue: {
      type: 'string',
      pattern: String.raw`^$|^-?\d+(\.\d+)?$`,
      description: 'Maximum value for range',
    },
    xAxisTitle: { type: 'string', minLength: 1, description: 'X-axis label' },
    yAxisTitle: { type: 'string', minLength: 1, description: 'Y-axis label' },
    hasBatch: { type: 'string', enum: ['true', 'false'] },
  },
  additionalProperties: false,
};

const scatterplotConfigSchema = {
  type: 'object',
  required: ['xAxis', 'yAxis', 'xAxisTitle', 'yAxisTitle'],
  properties: {
    xAxis: {
      type: 'string',
      minLength: 1,
      description: 'Numeric column for X-axis',
    },
    yAxis: {
      type: 'string',
      minLength: 1,
      description: 'Numeric column for Y-axis',
    },
    xAxisTitle: { type: 'string', minLength: 1, description: 'X-axis label' },
    yAxisTitle: { type: 'string', minLength: 1, description: 'Y-axis label' },
    hasBatch: { type: 'string', enum: ['true', 'false'] },
  },
  additionalProperties: false,
};

const timeSeriesConfigSchema = {
  type: 'object',
  required: ['categories', 'values', 'xAxisTitle', 'yAxisTitle'],
  properties: {
    categories: {
      type: 'string',
      minLength: 1,
      description: 'Date/timestamp column for X-axis',
    },
    values: {
      oneOf: [
        { type: 'string', minLength: 1 },
        { type: 'array', items: { type: 'string' }, minItems: 2 },
      ],
      description:
        'Column name(s) for Y-axis values (single value or JSON array)',
    },
    xAxisTitle: { type: 'string', minLength: 1, description: 'X-axis label' },
    yAxisTitle: { type: 'string', minLength: 1, description: 'Y-axis label' },
    hasBatch: { type: 'string', enum: ['true', 'false'] },
  },
  additionalProperties: false,
};

const plotTypeEnum = [
  'BAR_DIAGRAM',
  'PIE_CHART',
  'HISTOGRAM',
  'SCATTERPLOT',
  'TIME_SERIES_PLOT',
];

const configurationByPlotType = {
  oneOf: [
    {
      properties: {
        plotType: { const: 'BAR_DIAGRAM' },
        configuration: barDiagramConfigSchema,
      },
    },
    {
      properties: {
        plotType: { const: 'PIE_CHART' },
        configuration: pieChartConfigSchema,
      },
    },
    {
      properties: {
        plotType: { const: 'HISTOGRAM' },
        configuration: histogramConfigSchema,
      },
    },
    {
      properties: {
        plotType: { const: 'SCATTERPLOT' },
        configuration: scatterplotConfigSchema,
      },
    },
    {
      properties: {
        plotType: { const: 'TIME_SERIES_PLOT' },
        configuration: timeSeriesConfigSchema,
      },
    },
  ],
};

const plotItemSchemaBase = {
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
    plotType: {
      type: 'string',
      enum: plotTypeEnum,
      description: 'Type of plot',
    },
    configuration: {
      type: 'object',
      additionalProperties: true,
      description: 'Configuration settings for the plot',
    },
  },
};

export const plotItemSchema = {
  type: 'object',
  properties: {
    ...plotItemSchemaBase.properties,
    owner: {
      type: 'string',
      description: 'Owner of the plot',
    },
  },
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
        enum: plotTypeEnum,
        description: 'Type of plot to create',
      },
      configuration: {
        type: 'object',
        description: 'Configuration settings for the plot',
      },
    },
    additionalProperties: false,
    ...configurationByPlotType,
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
      example:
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
    },
    ...errorResponse409,
    ...standardErrors,
  },
};

export const listPlotsSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'List all plots for a data layer',
  description:
    'Retrieves all plots associated with a specific data layer.' +
    listAllDescription,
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
          example:[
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
            }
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
    ...standardErrors,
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
      ...plotItemSchemaBase,
      example:
        {
          id: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
          name: 'Traffic Flow Chart',
          plotType: 'TIME_SERIES_PLOT',
          configuration: {
            xAxis: 'timestamp',
            yAxis: 'vehicle_count',
            color: '#3366cc',
          },
        },
    },
    ...standardPublicErrors,
    ...errorResponse403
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
      items: selectItemSchema,
      example: [selectItemExample],
    },
    ...standardErrorsByName,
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
        enum: plotTypeEnum,
      },
      configuration: {
        type: 'object',
      },
    },
    additionalProperties: false,
    required: ['name', 'plotType', 'configuration'],
    ...configurationByPlotType,
  },
  response: {
    200: {
      ...plotItemSchema,
      example:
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
    },
    ...errorResponse409,
    ...standardErrors,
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
    ...standardErrors,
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
    ...standardPublicErrors,
    ...errorResponse403
  },
};

export const exportPlotImageSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Export plot as image',
  description: 'Exports a plot as an image',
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
    ...standardPublicErrors,
    ...errorResponse403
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
      example:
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
    },
    ...standardErrors,
  },
};

export const publishPlotSchema: FastifySchema = {
  tags: ['Plots'],
  summary: 'Publish plot image to marketplace',
  description: 'Publishes a plot image to the marketplace',
  params: {
    type: 'object',
    properties: {
      plotId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the plot to publish',
      },
    },
    required: ['plotId'],
  },
  querystring: publishQuerystringSchema,
  body: publishBodySchema,
  response: {
    ...publishResponseSchema,
    200: {
      ...publishResponseSchema[200],
      example: {
        message: 'Plot published successfully',
      },
    },
  },
};
