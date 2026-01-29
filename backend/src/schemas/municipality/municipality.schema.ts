// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';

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
      description: 'Name of the municipality',
    },
    region: {
      type: 'string',
      minLength: 1,
      description: 'Region of the municipality',
    },
    geographicalBoundary: {
      type: 'object',
      required: ['minLatitude', 'minLongitude', 'maxLatitude', 'maxLongitude'],
      properties: {
        minLatitude: {
          type: 'number',
          description: 'Minimun latitude of the municipality',
        },
        minLongitude: {
          type: 'number',
          description: 'Minimun longitude of the municipality',
        },
        maxLatitude: {
          type: 'number',
          description: 'Maximum latitude of the municipality',
        },
        maxLongitude: {
          type: 'number',
          description: 'Maximun longitude of the municipality',
        },
      },
    },
  },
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
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Barcelona',
          region: 'Catalonia',
          geographicalBoundary: {
            minLatitude: 41.32,
            minLongitude: 2.052,
            maxLatitude: 41.469,
            maxLongitude: 2.228,
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Validation error',
          details: 'Invalid geographical boundary coordinates',
        },
      ],
    },
    404: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Not found',
          details: 'Resource not found',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Database connection failed',
        },
      ],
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
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Barcelona',
          region: 'Catalonia',
          geographicalBoundary: {
            minLatitude: 41.32,
            minLongitude: 2.052,
            maxLatitude: 41.469,
            maxLongitude: 2.228,
          },
        },
      ],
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
      example: [
        {
          error: 'Internal server error',
          details: 'Database query failed',
        },
      ],
    },
  },
};

export const getAllMunicipalitiesSchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Get municipalities by filter',
  description: 'Returns all municipalities with the filter',
  querystring: {
    type: 'object',
    properties: {
      filters: { type: 'string' },
    },
  },
  response: {
    200: {
      ...listMunicipalitiesItems,
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Barcelona',
          region: 'Catalonia',
          geographicalBoundary: {
            minLatitude: 41.32,
            minLongitude: 2.052,
            maxLatitude: 41.469,
            maxLongitude: 2.228,
          },
        },
        {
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
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Bad request',
          details: 'Invalid filter parameter',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Database query failed',
        },
      ],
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
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to delete municipality',
        },
      ],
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
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Barcelona Updated',
          region: 'Catalonia',
          geographicalBoundary: {
            minLatitude: 41.32,
            minLongitude: 2.052,
            maxLatitude: 41.469,
            maxLongitude: 2.228,
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Validation error',
          details: 'Invalid geographical boundary',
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
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to update municipality',
        },
      ],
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
      items: municipalityItemSchema,
      example: [
        {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Barcelona',
          region: 'Catalonia',
          geographicalBoundary: {
            minLatitude: 41.32,
            minLongitude: 2.052,
            maxLatitude: 41.469,
            maxLongitude: 2.228,
          },
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Bad request',
          details: 'Invalid name parameter',
        },
      ],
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
      example: [
        {
          error: 'Internal server error',
          details: 'Database query failed',
        },
      ],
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
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to check dependencies',
        },
      ],
    },
  },
};
