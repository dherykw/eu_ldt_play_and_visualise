// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';
import { commonErrorExamples, municipalityExample } from './common-examples.js';
import {
  listAllDescription,
  paginationSchema,
  selectArrayResponseSchema,
  selectPaginatedResponseSchema,
} from './common-schemas.js';

export const municipalityItemSchema = {
  type: 'object',
  description: 'Municipality information',
  properties: {
    id: {
      type: 'string',
      format: 'uuid',
    },
    name: { type: 'string' },
    region: { type: 'string' },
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

const municipalityBodySchema = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      minLength: 1,
      maxLength: 50,
      description: 'Name of the municipality',
    },
    region: {
      type: 'string',
      minLength: 1,
      maxLength: 50,
      description: 'Region of the municipality',
    },
    geographicalBoundary: {
      type: 'object',
      required: ['minLatitude', 'minLongitude', 'maxLatitude', 'maxLongitude'],
      properties: {
        minLatitude: {
          type: 'number',
          minimum: -90,
          maximum: 90,
          description: 'Minimun latitude of the municipality',
        },
        minLongitude: {
          type: 'number',
          minimum: -180,
          maximum: 180,
          description: 'Minimun longitude of the municipality',
        },
        maxLatitude: {
          type: 'number',
          minimum: -90,
          maximum: 90,
          description: 'Maximum latitude of the municipality',
        },
        maxLongitude: {
          type: 'number',
          minimum: -180,
          maximum: 180,
          description: 'Maximun longitude of the municipality',
        },
      },
    },
  },
  additionalProperties: false,
  required: ['name', 'region', 'geographicalBoundary'],
};
const municipalityParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: {
    id: { type: 'string', format: 'uuid' },
  },
};

export const listMunicipalitiesItems = {
  type: 'array',
  items: municipalityItemSchema,
};

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
};

export const municipalitySchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Municipality management',
  description: 'Schema for managing municipality',
  body: municipalityBodySchema,
  response: {
    201: {
      ...municipalityItemSchema,
      example: [municipalityExample],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.validation],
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

export const getMunicipalitySchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Get municipality by ID',
  description: 'Returns a single municipality by its ID',
  params: municipalityParamsSchema,
  response: {
    200: {
      ...municipalityItemSchema,
      example: [municipalityExample],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Bad request',
          details: 'Invalid municipality ID format',
        },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Not found',
          details: 'Municipality with the given ID does not exist',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
    },
  },
};

export const getAllMunicipalitiesSchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Get municipalities by filter',
  description:
    'Returns all municipalities with the filter.' + listAllDescription,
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
          ...listMunicipalitiesItems,
          example: [
            municipalityExample,
            {
              ...municipalityExample,
              id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
              name: 'Madrid',
              region: 'Community of Madrid',
              geographicalBoundary: {
                minLatitude: 40.383,
                minLongitude: -3.834,
                maxLatitude: 40.478,
                maxLongitude: -3.525,
              },
            },
          ],
        },
        {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: municipalityItemSchema,
            },
            pagination: paginationSchema,
          },
          required: ['data', 'pagination'],
          example: {
            data: [
              municipalityExample,
              {
                ...municipalityExample,
                id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                name: 'Madrid',
                region: 'Community of Madrid',
                geographicalBoundary: {
                  minLatitude: 40.383,
                  minLongitude: -3.834,
                  maxLatitude: 40.478,
                  maxLongitude: -3.525,
                },
              },
            ],
            pagination: {
              total: 2,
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

export const deleteMunicipalitySchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Delete municipality by ID',
  description: 'Delete a single municipality by its ID',
  params: municipalityParamsSchema,
  response: {
    204: {
      type: 'null',
      description: 'Municipality deleted successfully',
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Bad request',
          details: 'Invalid municipality ID',
        },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Not found',
          details: 'Municipality not found',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
    },
  },
};

export const updateMunicipalitySchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Update municipality by ID',
  description: 'Update a single municipality by its ID',
  body: municipalityBodySchema,
  params: municipalityParamsSchema,
  response: {
    200: {
      ...municipalityItemSchema,
      example: [
        {
          ...municipalityExample,
          name: 'Barcelona Updated',
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.validation],
    },
    404: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Not found',
          details: 'Municipality not found',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
    },
  },
};

export const getMunicipalityByNameSchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Get municipality by name',
  description: 'Returns a single municipality by its name',
  params: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'array',
      items: { ...municipalityItemSchema, geographicalBoundary: undefined },
      example: [{...municipalityExample, geographicalBoundary: undefined} ],
    },
    400: {
      ...errorResponseSchema,
      example: [commonErrorExamples.badRequest],
    },
    404: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Not found',
          details: 'Municipality with the given name not found',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
    },
  },
};

export const checkMunicipalityDependenciesResponseSchema = {
  type: 'object',
  properties: {
    hasDependencies: {
      type: 'boolean',
      description: 'Whether the municipality has dependencies',
    },
    dependencies: {
      type: 'object',
      nullable: true,
      additionalProperties: true,
      description:
        'Municipality dependencies information including maps and related entities',
    },
  },
  required: ['hasDependencies', 'dependencies'],
};

export const checkMunicipalityDependenciesSchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Check municipality dependencies',
  description:
    'Checks if a municipality has dependencies (maps associated with it)',
  params: municipalityParamsSchema,
  response: {
    200: {
      ...checkMunicipalityDependenciesResponseSchema,
      example: [
        {
          hasDependencies: true,
          dependencies: {
            maps: [
              {
                id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                name: 'Barcelona Urban Map',
              },
            ],
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Bad request',
          details: 'Invalid municipality ID',
        },
      ],
    },
    401: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Unauthorized',
          details: 'Authentication required',
        },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Not found',
          details: 'Municipality not found',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [commonErrorExamples.internalError],
    },
  },
};
