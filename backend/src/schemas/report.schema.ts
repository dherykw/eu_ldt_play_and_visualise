// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';
import {
  errorResponse403,
  errorResponse409,
  listAllDescription,
  paginationSchema,
  selectArrayResponseSchema,
  selectPaginatedResponseSchema,
  standardErrors,
  standardPublicErrors,
} from './common-schemas.js';

export const scopeSchema = {
  type: 'string',
  enum: ['PRIVATE', 'RESTRICTED', 'PUBLIC'],
  description: 'Scope type of the report',
};

const configurationNameSchema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: {
      type: 'string',
      description: 'Name of the layer/plot',
    },
  },
};

const simplifiedLayerSchema = {
  type: 'object',
  required: ['layerId', 'configuration'],
  properties: {
    layerId: {
      type: 'string',
      format: 'uuid',
      description: 'ID of the layer',
    },
    configuration: configurationNameSchema,
  },
};

const simplifiedPlotSchema = {
  type: 'object',
  required: ['id', 'configuration'],
  properties: {
    id: {
      type: 'string',
      format: 'uuid',
      description: 'ID of the plot',
    },
    configuration: configurationNameSchema,
  },
};

export const reportItemBaseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid', description: 'ID of the report' },
    name: {
      type: 'string',
      description: 'Name of the report',
      maxLength: 100,
    },
    description: {
      type: 'string',
      description: 'Description of the report',
    },
    map_id: {
      type: 'string',
      format: 'uuid',
      description: 'ID of the map',
    },
    scope: scopeSchema,
    layers: {
      type: 'array',
      items: { type: 'string' },
      description: 'Layer configuration keys for the report',
    },
    plots: {
      type: 'array',
      items: { type: 'string' },
      description: 'Plot IDs for the report',
    },
    restricted_read: {
      type: 'array',
      items: { type: 'string' },
      description:
        'List read access roles. Only applicable when scope is RESTRICTED (optional)',
    },
    restricted_write: {
      type: 'array',
      items: { type: 'string' },
      description:
        'List read write access roles. Only applicable when scope is RESTRICTED (optional)',
    },
    frecuency: {
      type: 'string',
      description: 'iCalendar recurrence rule (RRULE format)',
    },
    instances: {
      type: 'integer',
      description: 'Count of generated report instances',
    },
    next_run: {
      type: ['string', 'null'],
      format: 'date-time',
      description: 'Next scheduled run date/time in UTC',
    },
    map: {
      type: 'object',
      description: 'map information',
      properties: {
        name: { type: 'string', description: 'Name of the map' },
        scope: scopeSchema,
        map_image: { type: 'string', description: 'Image of the map' },
        layers: {
          type: 'array',
          description: 'Map data layers with layerId and configuration.name',
          items: simplifiedLayerSchema,
        },
        plots: {
          type: 'array',
          description: 'Map plots with id and configuration.name',
          items: simplifiedPlotSchema,
        },
      },
    },
  },
};

export const reportItemSchema = {
  ...reportItemBaseSchema,
  properties: {
    ...reportItemBaseSchema.properties,
    owner: {
      type: 'string',
      format: 'uuid',
      description: 'Owner ID of the report',
    },
  },
};

export const reportListItemSchema = {
  ...reportItemSchema,
  properties: {
    ...reportItemSchema.properties,
    map: {
      ...reportItemSchema.properties.map,
      properties: {
        ...reportItemSchema.properties.map.properties,
        isOwner: {
          type: 'boolean',
          description: 'Indicates if the current user is the owner of the map',
        },
      },
    },
    actions: {
      type: 'object',
      description: 'Available actions for the report',
      properties: {
        readOnly: {
          type: 'boolean',
          description: 'Indicates if the report is read-only for the current user',
        },
      },
    },
  },
};

const REPORT_ID_EXAMPLE = 'r1e2p3o4-r5t6-7890-abcd-ef1234567890';
const MAP_ID_EXAMPLE = 'm1a2p3s4-i5d6-7890-abcd-ef1234567890';
const OWNER_ID_EXAMPLE = 'u1s2e3r4-i5d6-7890-abcd-ef1234567890';
const PLOT_ID_EXAMPLE = 'p1l2o3t4-i5d6-7890-abcd-ef1234567890';
const LAYER_ID_EXAMPLE = 'l1a2y3e4-r5i6-7890-abcd-ef1234567890';

const reportItemExampleBase = {
  id: REPORT_ID_EXAMPLE,
  name: 'Monthly Traffic Report',
  description: 'Monthly summary of traffic data',
  map_id: MAP_ID_EXAMPLE,
  scope: 'PUBLIC' as const,
  layers: ['traffic_flow'],
  plots: [PLOT_ID_EXAMPLE],
  frecuency: 'DTSTART:20251106T090000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=1',
  instances: 0,
  next_run: '2025-02-01T09:00:00Z',
  createdAt: '2025-01-01T10:00:00Z',
  updatedAt: '2025-01-15T14:30:00Z',
};

const reportItemExample = {
  ...reportItemExampleBase,
  owner: OWNER_ID_EXAMPLE,
};

const mapInfoBasic = {
  name: 'Traffic Analysis Map',
  scope: 'PUBLIC' as const,
};

const mapInfoComplete = {
  ...mapInfoBasic,
  map_image: 'base64-encoded-image-data',
  layers: [
    {
      layerId: LAYER_ID_EXAMPLE,
      configuration: { name: 'Traffic Flow Layer' },
    },
  ],
  plots: [
    {
      id: PLOT_ID_EXAMPLE,
      configuration: { name: 'Traffic Volume Plot' },
    },
  ],
};

export const reportBodySchema = {
  type: 'object',
  required: ['name', 'description', 'scope', 'layers', 'frecuency'],
  properties: {
    name: {
      type: 'string',
      maxLength: 50,
      minLength: 1,
      description: 'Name of the report',
    },
    description: {
      type: 'string',
      maxLength: 160,
      description: 'Description of the report',
    },
    scope: scopeSchema,
    layers: {
      type: 'array',
      items: {
        type: 'string',
        format: 'uuid',
        description: 'Layer configuration key',
      },
      minItems: 1,
      description:
        'Array of layer configuration keys for the report (at least one required)',
    },
    plots: {
      type: 'array',
      items: {
        type: 'string',
        format: 'uuid',
        description: 'Plot ID',
      },
      description: 'Array of plot IDs for the report (optional)',
    },
    frecuency: {
      type: 'string',
      description:
        'iCalendar recurrence rule (RRULE format). Examples: "DTSTART:20251106T090000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO" or "DTSTART:20251106T090000Z\nRRULE:FREQ=DAILY;COUNT=10"',
      minLength: 1,
      pattern: String.raw`^DTSTART:[0-9]{8}T[0-9]{6}Z(\nRRULE:FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;[A-Z0-9=,;]+)?)?$`,
    },
    restricted_read: {
      type: 'array',
      items: {
        type: 'string',
      },
      description:
        'List read access roles. Only applicable when scope is RESTRICTED (optional)',
    },
    restricted_write: {
      type: 'array',
      items: {
        type: 'string',
      },
      description:
        'List read write access roles. Only applicable when scope is RESTRICTED (optional)',
    },
  },
  additionalProperties: false,
};

export const getReportByNameSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'Get report by name',
  description:
    'Returns a specific Report by searching for its name within a map, ignoring case and accents',
  params: {
    type: 'object',
    required: ['mapId', 'name'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
      name: {
        type: 'string',
        description: 'Name of the report',
      },
    },
  },
  response: {
    200: {
      type: 'array',
      items: reportItemSchema,
      description:
        'Returns array with report if found, empty array if not found, sorted by name in ascending order',
      example: [
        {
          id: REPORT_ID_EXAMPLE,
          name: reportItemExample.name,
        },
      ],
    },
    ...errorResponse403,
    ...errorResponse409,
    ...standardErrors,
  },
};

export const listReportsSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'List all reports',
  description: 'Retrieves a list of all reports.' + listAllDescription,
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
          items: reportListItemSchema,
          example: [
            {
              ...reportItemExample,
              instances: 5,
              map: {
                ...mapInfoBasic,
                isOwner: false,
              },
              actions: {
                readOnly: false,
              },
            },
          ],
        },
        {
          type: 'object',
          properties: {
            data: { type: 'array', items: reportListItemSchema },
            pagination: paginationSchema,
          },
          required: ['data', 'pagination'],
          example: {
            data: [
              {
                ...reportItemExample,
                instances: 5,
                map: {
                  ...mapInfoBasic,
                  isOwner: false,
                },
                actions: {
                  readOnly: false,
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
    ...standardPublicErrors,
  },
};

export const createReportSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'Create a new report for a map',
  description:
    'Creates a new report attached to a specific map, including recurrence and template information.',
  params: {
    type: 'object',
    required: ['mapId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
    },
  },
  body: reportBodySchema,
  response: {
    201: {
      ...reportItemSchema,
      example: {
        ...reportItemExample,
        updatedAt: '2025-01-01T10:00:00Z',
      },
    },
    ...errorResponse403,
    ...errorResponse409,
    ...standardErrors,
  },
};

export const getReportsSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'Get all reports for a map',
  description: 'Retrieves a list of reports associated with a specific map',
  params: {
    type: 'object',
    required: ['mapId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
    },
  },
  response: {
    200: {
      type: 'array',
      items: reportItemSchema,
      example: [reportItemExample],
    },
    ...errorResponse403,
    ...standardErrors,
  },
};

export const getReportByIdSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'Get a specific report by ID',
  description: 'Retrieves a specific report by its ID for a given map',
  params: {
    type: 'object',
    required: ['mapId', 'reportId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
      reportId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the report',
      },
    },
  },
  response: {
    200: {
      ...reportItemBaseSchema,
      properties: {
        ...reportItemBaseSchema.properties,
        actions: {
          type: 'object',
          description: 'Available actions for the report',
          properties: {
            readOnly: {
              type: 'boolean',
              description: 'Indicates if the report is read-only for the current user',
            },
          },
        },
      },
      example: {
        ...reportItemExampleBase,
        map: mapInfoComplete,
        actions: {
          readOnly: false,
        },
      },
    },
    ...errorResponse403,
    ...standardPublicErrors,
  },
};

export const updateReportSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'Update an existing report',
  description:
    'Updates an existing report for a specific map, including name, description, scope, layers, plots and frequency configuration.',
  params: {
    type: 'object',
    required: ['mapId', 'reportId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
      reportId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the report to update',
      },
    },
  },
  body: reportBodySchema,
  response: {
    200: {
      ...reportItemSchema,
      example: {
        ...reportItemExample,
        name: 'Monthly Traffic Report Updated',
        description: 'Updated monthly summary of traffic data',
        scope: 'RESTRICTED',
        layers: ['traffic_flow', 'congestion'],
        frecuency: 'DTSTART:20251106T090000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO',
        next_run: '2025-02-03T09:00:00Z',
        updatedAt: '2025-01-20T16:45:00Z',
      },
    },
    ...errorResponse403,
    ...errorResponse409,
    ...standardErrors,
  },
};

export const deleteReportSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'Delete a report',
  description:
    'Deletes a report identified by its unique ID within a specific map',
  params: {
    type: 'object',
    required: ['mapId', 'reportId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
      reportId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the report to delete',
      },
    },
  },
  response: {
    204: {
      type: 'null',
      description: 'Report deleted successfully',
    },
    ...errorResponse403,
    ...standardErrors,
  },
};

export const getReportFileSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'Get a specific report file by ID',
  description: 'Retrieves a specific report file by its ID for a given map',
  params: {
    type: 'object',
    required: ['mapId', 'reportId'],
    properties: {
      mapId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the map',
      },
      reportId: {
        type: 'string',
        format: 'uuid',
        description: 'ID of the report',
      },
    },
  },
  response: {
    200: {
      type: 'string',
      format: 'binary',
      description: 'PDF report file',
      example: '<binary PDF data>',
    },
    ...errorResponse403,
    ...standardErrors,
  },
};
