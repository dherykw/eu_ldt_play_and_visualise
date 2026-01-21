// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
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
    201: municipalityItemSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const getMunicipalitySchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Get municipality by ID',
  description: 'Returns a single municipality by its ID',
  params: municipalityParamsSchema,
  response: {
    200: municipalityItemSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    200: listMunicipalitiesItems,
    400: errorResponseSchema,
    500: errorResponseSchema,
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
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const updateMunicipalitySchema: FastifySchema = {
  tags: ['Municipalities'],
  summary: 'Update municipality by ID',
  description: 'Update a single municipality by its ID',
  body: municipalityBodySchema,
  params: municipalityParamsSchema,
  response: {
    200: municipalityItemSchema,
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    },
    400: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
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
    200: checkMunicipalityDependenciesResponseSchema,
    400: errorResponseSchema,
    401: errorResponseSchema,
    404: errorResponseSchema,
    500: errorResponseSchema,
  },
};
