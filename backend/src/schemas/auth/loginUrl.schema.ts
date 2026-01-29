// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Víctor Joaquín Ruipérez Oya
 *   Anthony Leon
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';

export const AuthLoginUrlSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Get OAuth2 Login URL',
  description: `
    Generates the login URL (OAuth2).
    This URL allows redirecting the user to the OAuth2 provider to
    complete the authentication flow.
  `,
  querystring: {
    type: 'object',
    properties: {},
    required: [],
  },
  response: {
    200: {
      type: 'object',
      description: 'Returns the authentication URL in a JSON object.',
      properties: {
        loginUrl: {
          type: 'string',
          description: 'The OAuth2 authentication URL.',
        },
      },
      required: ['loginUrl'],
      example: [
        {
          loginUrl: 'https://oauth2.provider.com/authorize?response_type=...',
        },
      ],
    },
    500: {
      type: 'object',
      description:
        'Error generating the login URL or processing authentication.',
      properties: {
        error: { type: 'string' },
        detail: { type: 'string' },
      },
      required: ['error', 'detail'],
      example: [
        {
          error: 'Failed to generate login URL',
          detail: 'Internal server error',
        },
      ],
    },
  },
};
