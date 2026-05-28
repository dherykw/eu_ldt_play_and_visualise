// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';
import {
  commonUUIDs,
  mapExample,
  mapExampleWithOwner,
  selectItemExample,
} from './common-examples.js';
import {
  errorResponse401,
  errorResponse403,
  errorResponse409,
  errorResponse500,
  listAllDescription,
  standardErrors,
  standardErrorsByName,
  standardPublicErrors,
} from './common-schemas.js';

export const configurationSchema = {
  type: 'object',
  properties: {
    key: { type: 'string', description: 'Configuration key' },
    name: { type: 'string', description: 'Configuration name' },
    visibility: { type: 'boolean', description: 'Visibility flag' },
    dataLayerId: { type: 'string', format: 'uuid', description: 'ID of the data layer' },
  },
  additionalProperties: false,
  description: 'Configuration object',
  maxProperties: 250,
};

const baseLayerConfiguration = {
  key: {
    type: 'string',
    description: 'Layer configuration key',
  },
  name: {
    type: 'string',
    minLength: 1,
    maxLength: 50,
    description: 'Layer configuration name',
  },
  opacity: {
    type: 'number',
    minimum: 0,
    maximum: 100,
    description: 'Layer opacity value between 0 and 100',
  },
  visibility: { type: 'boolean', description: 'Layer visibility' },
  interactive: { type: 'string', enum: ['true', 'false'] },
  beforeKey: {
    type: ['string', 'null'],
    description: 'Key of layer to render before',
  },
  color: { type: 'string', description: 'Color configuration' },
  height: { type: 'string' },
  unit: { type: 'string', enum: ['M', 'DM', 'CM', 'MM'] },
  batchExecutionId: {
    type: 'string',
    description: 'Selected batch execution ID for this layer',
  },
};

export const layerConfigurationSchema = {
  oneOf: [
    {
      type: 'object',
      required: [
        'key',
        'type',
        'name',
        'opacity',
        'visibility',
        'interactive',
        'beforeKey',
        'color',
        'height',
        'unit',
      ],
      properties: {
        ...baseLayerConfiguration,
        type: {
          type: 'string',
          enum: ['fill', 'line', 'circle', 'fill-extrusion'],
        },
        batchExecutionId: baseLayerConfiguration.batchExecutionId,
      },
      additionalProperties: false,
    },
    {
      type: 'object',
      required: [
        'key',
        'type',
        'name',
        'opacity',
        'visibility',
        'interactive',
        'beforeKey',
        'color',
        'height',
        'unit',
        'mapFonts',
        'propField',
      ],
      properties: {
        ...baseLayerConfiguration,
        type: { type: 'string', const: 'symbol' },
        mapFonts: { type: 'string' },
        propField: { type: 'string' },
        batchExecutionId: baseLayerConfiguration.batchExecutionId,
      },
      additionalProperties: false,
    },
  ],
};

export const scopeSchema = {
  type: 'string',
  enum: ['PRIVATE', 'RESTRICTED', 'PUBLIC'],
  description: 'Type of the scope',
};

export const municipalitiesSchema = {
  type: 'object',
  properties: {
    id: {
      type: 'string',
      format: 'uuid',
      description: 'ID of the municipality',
    },
    name: { type: 'string' },
    geographicalBoundary: {
      type: 'object',
      properties: {
        minLatitude: { type: 'number' },
        minLongitude: { type: 'number' },
        maxLatitude: { type: 'number' },
        maxLongitude: { type: 'number' },
      },
    },
  },
};

export const dataLayerSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid', description: 'ID of the data layer' },
    layerId: {
      type: 'string',
      format: 'uuid',
      description: 'ID of the map data layer',
    },
    configuration: layerConfigurationSchema,
  },
};

export const plotSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid', description: 'ID of the plot' },
    configuration: configurationSchema,
  },
  additionalProperties: false,
};

export const listMapSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'List all maps',
  description: 'Retrieves a list of all maps.' + listAllDescription,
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
      example: [mapExample],
    },
    ...standardPublicErrors,
  },
};

export const mapBodySchema = {
  type: 'object',
  required: [
    'name',
    'scope',
    'description',
    'style_url',
    'layers',
    'plots',
    'municipalities',
  ],
  properties: {
    name: {
      type: 'string',
      maxLength: 50,
      minLength: 1,
      description: 'Name of the map',
    },
    scope: scopeSchema,
    description: {
      type: 'string',
      maxLength: 160,
      minLength: 1,
      description: 'Description of the map',
    },
    style_url: {
      type: 'string',
      format: 'uuid',
      description: 'Style URL of the map',
    },
    layers: {
      type: 'array',
      items: dataLayerSchema,
    },
    plots: {
      type: 'array',
      items: plotSchema,
    },
    municipalities: {
      type: 'array',
      items: {
        type: 'string',
        format: 'uuid',
      },
      description: 'List of municipalities IDs',
    },
    restricted_read: {
      type: 'array',
      items: {
        type: 'string',
      },
      description: 'List read access roles. Only applicable when scope is RESTRICTED (optional)',
    },
    restricted_write: {
      type: 'array',
      items: {
        type: 'string',
      },
      description: 'List read write access roles. Only applicable when scope is RESTRICTED (optional)',
    },
  },
  additionalProperties: false,
};

export const createMapSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Create a new map',
  description: 'Creates a new map with the specified details',
  body: mapBodySchema,
  response: {
    201: {
      example: mapExampleWithOwner,
    },
    ...errorResponse409,
    ...standardErrors,
  },
};

export const getMapByIdSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Get map by ID',
  description: 'Retrieves a single map by its unique identifier',
  params: {
    type: 'object',
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
    },
    required: ['mapId'],
  },

  response: {
    200: {
      example: mapExample,
    },
    ...errorResponse403,
    ...standardPublicErrors,
  },
};

export const updateMapSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Update an existing map',
  description:
    'Updates a map identified by its unique ID with the provided details',
  params: {
    type: 'object',
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map to update',
      },
    },
    required: ['mapId'],
  },
  body: mapBodySchema,
  response: {
    200: {
      example: mapExampleWithOwner,
    },
    ...errorResponse403,
    ...errorResponse409,
    ...standardErrors,
  },
};

export const deleteMapSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Delete a map',
  description: 'Deletes a map identified by its unique ID',
  params: {
    type: 'object',
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map to delete',
      },
    },
    required: ['mapId'],
  },
  response: {
    204: {
      type: 'null',
      description: 'map deleted successfully',
    },
    ...errorResponse403,
    ...standardErrors,
  },
};

export const getMapByNameSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Get map by name',
  description:
    'Returns a specific Map source by searching for its name, ignoring case and accents',
  params: {
    type: 'object',
    required: ['name'],
    properties: {
      name: {
        type: 'string',
        maxLength: 50,
        minLength: 1,
        description: 'Name of the map',
      },
    },
  },
  response: {
    200: {
      example: [selectItemExample],
    },
    ...standardErrorsByName,
  },
};

export const exportMapImageSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Export a map as an image',
  description:
    'Renders a map based on its ID and returns it as a downloadable image file (PNG, JPEG, etc.).',
  params: {
    type: 'object',
    required: ['mapId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map to export.',
      },
    },
  },
  querystring: {
    type: 'object',
    required: ['exportData'],
    properties: {
      exportData: {
        type: 'string',
        description: 'A URL-encoded JSON object with export parameters.',
      },
    },
  },
  response: {
    200: {
      description: 'The rendered map image file.',
      content: {
        'image/png': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
        'image/jpeg': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
        'image/svg+xml': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
        'image/gif': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
      },
      example: ['<binary image data>'],
    },
    ...errorResponse403,
    ...standardPublicErrors,
  },
};

export const exportMapDataSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Export a map as a data',
  description: 'Returns a downloadable data file (GeoJSON).',
  params: {
    type: 'object',
    required: ['mapId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map to export.',
      },
    },
  },
  response: {
    200: {
      description: 'The rendered map data file as GeoJSON.',
      content: {
        'application/json': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
      },
      example: ['<binary GeoJSON data>'],
    },
    ...errorResponse403,
    ...standardPublicErrors,
  },
};

export const getInstanceFileSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Get instance file for download',
  description: 'Downloads the document content associated with an instance',
  params: {
    type: 'object',
    properties: {
      mapId: { type: 'string', format: 'uuid' },
      reportId: { type: 'string', format: 'uuid' },
      instanceId: { type: 'string', format: 'uuid' },
    },
    required: ['mapId', 'reportId', 'instanceId'],
  },
  response: {
    200: {
      description: 'File content',
      type: 'string',
      format: 'binary',
      example: ['<binary file data>'],
    },
    ...errorResponse403,
    ...standardPublicErrors,
  },
};

export const checkMapDependenciesResponseSchema = {
  type: 'object',
  properties: {
    hasDependencies: {
      type: 'boolean',
      description: 'Whether the map has dependencies',
    },
    dependencies: {
      type: 'object',
      nullable: true,
      additionalProperties: true,
      description:
        'Map dependencies information including reports, plots, and data layers',
    },
  },
  required: ['hasDependencies', 'dependencies'],
};

export const checkMapDependenciesSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Check map dependencies',
  description:
    'Checks if a map has dependencies (reports, plots, and data layers associated with it)',
  response: {
    200: {
      ...checkMapDependenciesResponseSchema,
      example:
        {
          hasDependencies: true,
          dependencies: {
            reports: [
              {
                id: 'r1e2p3o4-r5t6-7890-abcd-ef1234567890',
                name: 'Monthly Traffic Report',
              },
            ],
            plots: [],
            dataLayers: [],
          },
        },
    },
    ...errorResponse403,
    ...standardErrors,
  },
};

export const checkMapLayerDependenciesSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Check map layer dependencies',
  description:
    'Checks if a map layer has dependencies and returns the map with filtered MapDatalayers',
  params: {
    type: 'object',
    properties: {
      mapId: { type: 'string', format: 'uuid' },
      layerId: { type: 'string', format: 'uuid' },
    },
    required: ['mapId', 'layerId'],
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      example:
        {
          id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
          name: 'City Traffic Map',
          layers: [
            {
              id: commonUUIDs.layer,
              layerId: commonUUIDs.dataLayer,
              configuration: {},
            },
          ],
        },
    },
    ...errorResponse403,
    ...standardErrors,
  },
};

export const checkMapPlotDependenciesSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Check map plot dependencies',
  description:
    'Checks if a map plot has dependencies and returns reports that use it',
  params: {
    type: 'object',
    properties: {
      mapId: { type: 'string', format: 'uuid' },
      plotId: { type: 'string', format: 'uuid' },
    },
    required: ['mapId', 'plotId'],
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      example: 
        {
          hasDependencies: true,
          reports: [
            {
              id: 'r1e2p3o4-r5t6-7890-abcd-ef1234567890',
              name: 'Monthly Traffic Report',
            },
          ],
        },
    },
    ...errorResponse403,
    ...standardErrors,
  },
};

export const getPublishCategoriesSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Get publish categories',
  description: 'Retrieves the list of available publish categories',
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Category identifier' },
          name: { type: 'string', description: 'Category name' },
          description: { type: 'string', description: 'Category description' },
        },
        required: ['id', 'name', 'description'],
      },
      example: [
        {
          id: 'analytics',
          name: 'Analytics',
          description: 'Data analytics and visualisation tools',
        },
      ],
    },
    ...errorResponse401,
    ...errorResponse403,
    ...errorResponse500,
  },
};

export const publishMapSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Publish map image to marketplace',
  description: 'Publishes a map image to the marketplace',
  params: {
    type: 'object',
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map to publish',
      },
    },
    required: ['mapId'],
  },
  querystring: {
    type: 'object',
    required: ['exportData'],
    properties: {
      exportData: {
        type: 'string',
        description: 'A URL-encoded JSON object with export parameters.',
      },
    },
  },
  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        maxLength: 100,
        description: 'Publication name',
      },
      description: {
        type: 'string',
        minLength: 1,
        maxLength: 500,
        description: 'Publication description',
      },
      categories: {
        type: 'string',
        minLength: 1,
        description: 'Category identifier',
      },
      licence: {
        type: 'string',
        minLength: 1,
        maxLength: 100,
        description: 'Licence type',
      },
      price: {
        type: 'number',
        minimum: 0,
        description: 'Price for the publication',
      },
    },
    required: ['name', 'description', 'categories', 'licence'],
    additionalProperties: false,
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'Response message' },
      },
      example: {
        message: 'Map published successfully',
      },
    },
    ...errorResponse401,
    ...errorResponse403,
    ...errorResponse500,
  },
};
