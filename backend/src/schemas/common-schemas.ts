// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Avilés Carrión
 */

import { commonErrorExamples } from './common-examples.js';

export const paginationSchema = {
  type: 'object',
  properties: {
    total: { type: 'number' },
    page: { type: 'number' },
    pageSize: { type: 'number' },
    totalPages: { type: 'number' },
  },
  required: ['total', 'page', 'pageSize', 'totalPages'],
};

export const selectItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
  },
  required: ['id', 'name'],
};

export const selectArrayResponseSchema = {
  type: 'array',
  items: selectItemSchema,
  example: [
    { id: 'uuid-1', name: 'Example 1' },
    { id: 'uuid-2', name: 'Example 2' },
  ],
};

export const selectPaginatedResponseSchema = {
  type: 'object',
  properties: {
    data: { type: 'array', items: selectItemSchema },
    pagination: paginationSchema,
  },
  required: ['data', 'pagination'],
  example: {
    data: [
      { id: 'uuid-1', name: 'Example 1' },
      { id: 'uuid-2', name: 'Example 2' },
    ],
    pagination: {
      total: 100,
      page: 1,
      pageSize: 10,
      totalPages: 10,
    },
  },
};

export const listAllDescription =
  '\n\n**Response formats:**\n' +
  '- Default: Returns array directly `[{...}]`\n' +
  '- With `page`/`pageSize`: Returns `{ data: [{...}], pagination: {...} }`\n' +
  '- With `select=true` (no pagination): Returns `[{ id, name }]`\n' +
  '- With `select=true` + pagination: Returns `{ data: [{ id, name }], pagination: {...} }`';

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
};

export const errorResponse400 = {
  400: {
    ...errorResponseSchema,
    example: commonErrorExamples.badRequest,
  },
} as const;

export const errorResponse401 = {
  401: {
    ...errorResponseSchema,
    example: commonErrorExamples.unauthorized,
  },
} as const;

export const errorResponse403 = {
  403: {
    ...errorResponseSchema,
    example: commonErrorExamples.forbidden,
  },
} as const;

export const errorResponse409 = {
  409: {
    ...errorResponseSchema,
    example: commonErrorExamples.conflict,
  },
} as const;

export const errorResponse500 = {
  500: {
    ...errorResponseSchema,
    example: commonErrorExamples.internalError,
  },
} as const;

export const standardPublicErrors = {
  ...errorResponse400,
  ...errorResponse500,
}

export const standardErrors = {
  ...errorResponse401,
  ...standardPublicErrors,
} as const;

export const publicErrors = {
  ...errorResponse400,
  ...errorResponse500,
} as const;

export const standardErrorsByName = {
  ...errorResponse400,
  ...errorResponse401,
  ...errorResponse500,
} as const;

export const publishQuerystringSchema = {
  type: 'object',
  required: ['exportData'],
  properties: {
    exportData: {
      type: 'string',
      description: 'A URL-encoded JSON object with export parameters.',
    },
  },
} as const;

export const publishBodySchema = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      minLength: 1,
      maxLength: 256,
      description: 'Display name for the product offering in the marketplace catalogue',
    },
    description: {
      type: 'string',
      minLength: 1,
      maxLength: 2048,
      description: 'Detailed description of the asset',
    },
    categories: {
      anyOf: [
        {
          type: 'string',
          minLength: 1,
          description: 'Category identifier (single string or JSON array)',
        },
        {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          description: 'Array of category identifiers',
        },
      ],
      description: 'One or more category identifiers',
    },
    licence: {
      type: 'string',
      minLength: 1,
      maxLength: 128,
      description: 'Licence identifier (e.g. Apache-2.0, CC-BY-4.0, MIT)',
    },
    price: {
      type: ['number', 'null'],
      minimum: 0,
      description: 'Price in EUR. Omit or set to null for free offerings; 0 also creates a free offering',
    },
  },
  required: ['name', 'description', 'categories', 'licence'],
  additionalProperties: false,
} as const;

export const publishResponseSchema = {
  200: {
    type: 'object',
    properties: {
      message: { type: 'string', description: 'Response message' },
    },
  },
  ...errorResponse401,
  ...errorResponse403,
  ...errorResponse500,
} as const;
