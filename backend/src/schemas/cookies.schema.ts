// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 */
export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
};

export const getCookiesSchema = {
  tags: ['Cookies'],
  summary: 'Retrieve all available cookies',
  description:
    'This endpoint retrieves all cookies that can be accepted by users.',
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      example: [
        [
          {
            id: 'f5g6h7i8-j9k0-1234-lmno-p56789012345',
            name: 'analytics_cookie',
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'g6h7i8j9-k0l1-2345-mnop-q67890123456',
            name: 'marketing_cookie',
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
        ],
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Bad request',
          details: 'Invalid request',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve cookies',
        },
      ],
    },
  },
};
