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

const errorResponse401 = {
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

export const errorResponseSchema401 = errorResponse401;
export const errorResponseSchema500 = errorResponse500;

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
  ...errorResponse409,
  ...errorResponse500,
} as const;
