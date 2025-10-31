import { FastifySchema } from 'fastify';
import { errorResponseSchema } from './map.schema.js';

export const reportConfigurationSchema = {
  type: 'object',
  additionalProperties: true,
  description: 'Configuration object for the report',
};

export const reportInstanceSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    timestamp: { type: 'string', format: 'date-time' },
    file: { type: 'string', format: 'uri' },
  },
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
    owner: {
      type: 'string',
      format: 'uuid',
      description: 'Owner ID of the report',
    },
    map: {
      type: 'string',
      format: 'uuid',
      description: 'Map ID associated with the report',
    },
    recurrence: {
      type: 'string',
      description: 'iCalendar recurrence rule',
    },
    template: {
      type: 'string',
      description: 'Template used for the report',
    },
    instances: {
      type: 'array',
      items: reportInstanceSchema,
      description: 'Report instances generated over time',
    },
  },
};

export const reportBodySchema = {
  type: 'object',
  required: ['name', 'description', 'template', 'owner', 'recurrence'],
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
    owner: {
      type: 'string',
      format: 'uuid',
      description: 'Owner ID of the report',
    },
    recurrence: {
      type: 'string',
      description: 'iCalendar recurrence rule',
    },
    template: {
      type: 'string',
      description: 'Template used for the report',
    },
    content: {
      type: 'object',
      description: 'Content configuration for the report',
    },
    configuration: {
      ...reportConfigurationSchema,
      description: 'Additional configuration for the report',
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
