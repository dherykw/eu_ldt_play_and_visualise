// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Avilés Carrión
 */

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
