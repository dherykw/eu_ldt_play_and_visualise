// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';

export const configurationSchema = {
  type: 'object',
  additionalProperties: { type: 'string' },
  description: 'Configuration object',
  maxProperties: 250,
};

export const scopeSchema = {
  type: 'string',
  enum: ['PRIVATE', 'RESTRICTED', 'PUBLIC'],
  description: 'Type of the scope',
};

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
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
    configuration: configurationSchema,
  },
};

export const plotSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid', description: 'ID of the plot' },
    configuration: configurationSchema,
  },
};

const geoJsonFeatureCollectionSchema = {
  type: 'object',
  properties: {
    type: { type: 'string', const: 'FeatureCollection' },
    features: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', const: 'Feature' },
          geometry: true,
          properties: true,
        },
        required: ['type', 'geometry', 'properties'],
      },
    },
  },
  required: ['type', 'features'],
};

export const mapItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid', description: 'ID of the map' },
    name: {
      type: 'string',
      maxLength: 50,
      description: 'Name of the map',
    },
    owner: { type: 'string', format: 'uuid', description: 'Owner ID' },
    scope: scopeSchema,
    description: {
      type: 'string',
      description: 'Description of the map',
    },
    data: {
      type: 'string',
      description: 'Data of the map',
    },
    style_url: {
      type: 'string',
      description: 'Style URL of the map',
    },
    map_image: {
      type: 'string',
      description: 'Image of the map',
    },
    municipalities: {
      type: 'array',
      items: municipalitiesSchema,
    },
    layers: {
      type: 'array',
      items: dataLayerSchema,
    },
    plots: {
      type: 'array',
      items: plotSchema,
    },
  },
};

export const listMapSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'List all maps',
  description: 'Retrieves a list of all maps',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'array',
      items: mapItemSchema,
      example: [
        {
          id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
          name: 'City Traffic Map',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          scope: 'PUBLIC',
          description: 'Real-time traffic monitoring map',
          style_url: 'https://example.com/styles/traffic.json',
          map_image: 'https://example.com/images/traffic-map.png',
          municipalities: [],
          layers: [
            {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              layerId: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
              configuration: {
                visibility: 'visible',
                opacity: '1.0',
              },
            },
          ],
          plots: [],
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
          details: 'Failed to retrieve maps',
        },
      ],
    },
  },
};

export const createMapSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Create a new map',
  description: 'Creates a new map with the specified details',
  body: {
    type: 'object',
    required: ['name', 'scope', 'layers', 'plots'],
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
        description: 'Description of the map',
      },
      style_url: {
        type: 'string',
        description: 'Style URL of the map',
      },
      map_image: {
        type: 'string',
        description: 'Image of the map',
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
    },
  },
  response: {
    201: {
      ...mapItemSchema,
      example: [
        {
          id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
          name: 'City Traffic Map',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          scope: 'PUBLIC',
          description: 'Real-time traffic monitoring map',
          style_url: 'https://example.com/styles/traffic.json',
          map_image: 'https://example.com/images/traffic-map.png',
          municipalities: [],
          layers: [
            {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              layerId: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
              configuration: {
                visibility: 'visible',
                opacity: '1.0',
              },
            },
          ],
          plots: [],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        { error: 'Validation error', details: 'Invalid map configuration' },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to create map',
        },
      ],
    },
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
      ...mapItemSchema,
      example: [
        {
          id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
          name: 'City Traffic Map',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          scope: 'PUBLIC',
          description: 'Real-time traffic monitoring map',
          style_url: 'https://example.com/styles/traffic.json',
          map_image: 'https://example.com/images/traffic-map.png',
          municipalities: [],
          layers: [
            {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              layerId: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
              configuration: {
                visibility: 'visible',
                opacity: '1.0',
              },
            },
          ],
          plots: [],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid map ID format' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve map',
        },
      ],
    },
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
  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        maxLength: 50,
        minLength: 1,
        description: 'Name of the map',
      },
      scope: scopeSchema,
      style_url: {
        type: 'string',
        description: 'Style URL of the map',
      },
      map_image: {
        type: 'string',
        description: 'Image of the map',
      },
      layers: {
        type: 'array',
        items: dataLayerSchema,
      },
      plots: {
        type: 'array',
        items: plotSchema,
      },
    },
  },
  response: {
    200: {
      ...mapItemSchema,
      example: [
        {
          id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
          name: 'City Traffic Map Updated',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          scope: 'RESTRICTED',
          description: 'Real-time traffic monitoring map',
          style_url: 'https://example.com/styles/traffic-v2.json',
          map_image: 'https://example.com/images/traffic-map-v2.png',
          municipalities: [],
          layers: [
            {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              layerId: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
              configuration: {
                visibility: 'visible',
                opacity: '0.8',
              },
            },
          ],
          plots: [],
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
          details: 'Failed to update map',
        },
      ],
    },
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
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Cannot delete map',
          details: 'Map has active dependencies',
          dependencies: {
            reports: ['report-id-1'],
          },
        },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Map not found' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to delete map',
        },
      ],
    },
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
      type: 'array',
      items: mapItemSchema,
      example: [
        {
          id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
          name: 'City Traffic Map',
          owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
          scope: 'PUBLIC',
          description: 'Real-time traffic monitoring map',
          style_url: 'https://example.com/styles/traffic.json',
          map_image: 'https://example.com/images/traffic-map.png',
          municipalities: [],
          layers: [
            {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              layerId: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
              configuration: {
                visibility: 'visible',
                opacity: '1.0',
              },
            },
          ],
          plots: [],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid name parameter' }],
    },
    404: {
      type: 'array',
      items: mapItemSchema,
      description: 'Returns empty array when no map is found',
      example: [[]],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to search map',
        },
      ],
    },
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
        description: 'A URL-encoded JSON string with export parameters.',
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
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid export parameters' }],
    },
    403: {
      ...errorResponseSchema,
      example: [
        { error: 'Forbidden', details: 'No permission to export this map' },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Map not found' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to export map image',
        },
      ],
    },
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
      ...geoJsonFeatureCollectionSchema,
      example: [
        {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [2.1734, 41.3851],
              },
              properties: {
                name: 'Barcelona',
                traffic: 'high',
              },
            },
          ],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid map ID' }],
    },
    403: {
      ...errorResponseSchema,
      example: [
        { error: 'Forbidden', details: 'No permission to export this map' },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Map not found' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to export map data',
        },
      ],
    },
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
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Instance file not found' }],
    },
    403: {
      ...errorResponseSchema,
      example: [
        { error: 'Forbidden', details: 'No permission to access this file' },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve instance file',
        },
      ],
    },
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
      example: [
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
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid map ID' }],
    },
    401: {
      type: 'object',
      additionalProperties: true,
      example: [{ error: 'Authentication required' }],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Map not found' }],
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

export const checkMapLayerDependenciesSchema: FastifySchema = {
  tags: ['Maps'],
  summary: 'Check map layer dependencies',
  description:
    'Checks if a map layer has dependencies and returns the map with filtered MapDatalayers',
  params: {
    type: 'object',
    properties: {
      mapId: { type: 'string', format: 'uuid' },
      layerKey: { type: 'string' },
    },
    required: ['mapId', 'layerKey'],
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      example: [
        {
          id: 'm1a2p3s4-i5d6-7890-abcd-ef1234567890',
          name: 'City Traffic Map',
          layers: [
            {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              layerId: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
              configuration: {},
            },
          ],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        { error: 'Bad request', details: 'Invalid map ID or layer key' },
      ],
    },
    401: {
      type: 'object',
      additionalProperties: true,
      example: [{ error: 'Authentication required' }],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Map or layer not found' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to check layer dependencies',
        },
      ],
    },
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
      example: [
        {
          hasDependencies: true,
          reports: [
            {
              id: 'r1e2p3o4-r5t6-7890-abcd-ef1234567890',
              name: 'Monthly Traffic Report',
            },
          ],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [{ error: 'Bad request', details: 'Invalid map ID or plot ID' }],
    },
    401: {
      type: 'object',
      additionalProperties: true,
      example: [{ error: 'Authentication required' }],
    },
    404: {
      ...errorResponseSchema,
      example: [{ error: 'Not found', details: 'Map or plot not found' }],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to check plot dependencies',
        },
      ],
    },
  },
};
