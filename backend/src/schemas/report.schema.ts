// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';
import { errorResponseSchema } from './map.schema.js';

export const scopeSchema = {
  type: 'string',
  enum: ['PRIVATE', 'RESTRICTED', 'PUBLIC'],
  description: 'Scope type of the report',
};

export const reportItemSchema = {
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
    owner: {
      type: 'string',
      format: 'uuid',
      description: 'Owner ID of the report',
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
    frecuency: {
      type: 'string',
      description: 'iCalendar recurrence rule (RRULE format)',
    },
    instances: {
      type: 'integer',
      description: 'Count of generated report instances',
      default: 0,
    },
    next_run: {
      type: ['string', 'null'],
      format: 'date-time',
      description: 'Next scheduled run date/time in UTC',
    },
    createdAt: {
      type: 'string',
      format: 'date-time',
      description: 'Creation date/time in UTC',
    },
    updatedAt: {
      type: 'string',
      format: 'date-time',
      description: 'Last update date/time in UTC',
    },
  },
};

export const reportBodySchema = {
  type: 'object',
  required: ['name', 'description', 'scope', 'layers', 'frecuency'],
  properties: {
    name: {
      type: 'string',
      maxLength: 100,
      minLength: 1,
      description: 'Name of the report',
    },
    description: {
      type: 'string',
      description: 'Description of the report',
    },
    scope: scopeSchema,
    layers: {
      type: 'array',
      items: {
        type: 'string',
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
        description: 'Plot ID',
      },
      description: 'Array of plot IDs for the report (optional)',
    },
    frecuency: {
      type: 'string',
      description:
        'iCalendar recurrence rule (RRULE format). Examples: "DTSTART:20251106T090000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO" or "DTSTART:20251106T090000Z\nRRULE:FREQ=DAILY;COUNT=10"',
      minLength: 1,
    },
  },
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
        'Returns array with report if found, empty array if not found',
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const listReportsSchema: FastifySchema = {
  tags: ['Reports'],
  summary: 'List all reports',
  description: 'Retrieves a list of all reports',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'array',
      items: reportItemSchema,
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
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
    201: reportItemSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    },
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    200: reportItemSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    200: reportItemSchema,
    400: errorResponseSchema,
    401: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    400: errorResponseSchema,
    401: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    },
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};
