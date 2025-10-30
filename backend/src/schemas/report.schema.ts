import { FastifySchema } from 'fastify';
import { errorResponseSchema } from './map.schema.js';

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
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string' },
    description: { type: 'string' },
    owner: { type: 'string', format: 'uuid' },
    map: { type: 'string', format: 'uuid' },
    recurrence: { type: 'string', description: 'iCalendar recurrence rule' },
    template: { type: 'string' },
    instances: {
      type: 'array',
      items: reportInstanceSchema,
    },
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
      mapId: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['name', 'description', 'template', 'owner', 'recurrence'],
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      owner: { type: 'string', format: 'uuid' },
      recurrence: {
        type: 'string',
        description: 'iCalendar recurrence rule',
      },
      template: { type: 'string' },
      content: { type: 'object' },
      configuration: { type: 'object' },
    },
  },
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
      mapId: { type: 'string', format: 'uuid' },
    },
  },
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'number', minimum: 1, default: 1 },
      limit: { type: 'number', minimum: 1, maximum: 100, default: 10 },
      sortBy: { type: 'string', enum: ['name', 'createdAt', 'updatedAt'] },
      sortOrder: { type: 'string', enum: ['ASC', 'DESC'] },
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
      mapId: { type: 'string', format: 'uuid' },
      reportId: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: reportItemSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};
