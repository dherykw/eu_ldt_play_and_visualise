// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';
import {
  errorResponse401,
  errorResponse403,
  errorResponse500,
} from './common-schemas.js';

export const getPublishCategoriesSchema: FastifySchema = {
  tags: ['Marketplace'],
  summary: 'Get publish categories',
  description: 'Retrieves the list of available publish categories',
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Category identifier' },
          name: { type: 'string', description: 'Category name' },
          description: { type: 'string', description: 'Category description' },
        },
        required: ['id', 'name', 'description'],
      },
      example: [
        {
          id: 'analytics',
          name: 'Analytics',
          description: 'Data analytics and visualisation tools',
        },
      ],
    },
    ...errorResponse401,
    ...errorResponse403,
    ...errorResponse500,
  },
};
