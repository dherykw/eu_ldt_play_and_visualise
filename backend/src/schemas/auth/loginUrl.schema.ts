// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Víctor Joaquín Ruipérez Oya
 *   Anthony Leon
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifySchema } from 'fastify';

export const AuthLoginUrlSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Redirect to OAuth2 Login',
  description: `
    Redirects the user to the OAuth2 provider's login page.
    This endpoint performs an HTTP 302 redirect to complete the authentication flow.
    Use a real browser or HTTP client that follows redirects.
  `,
  querystring: {
    type: 'object',
    properties: {},
    required: [],
  },
  response: {
    302: {
      description: 'Redirects to the OAuth2 authentication URL.',
      headers: {
        Location: {
          type: 'string',
          description: 'OAuth2 provider authentication URL',
          example: 'https://oauth2.provider.com/authorize?response_type=code&client_id=...',
        },
      },
    },
    500: {
      type: 'object',
      description:
        'Error generating the login URL or processing authentication.',
      properties: {
        error: { type: 'string' },
      },
      required: ['error'],
      example: { error: 'Failed to generate login URL' },
    },
  },
};
