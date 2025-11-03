// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Adriel García Díaz
 *   Victor J. Ruiperez
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Víctor Joaquín Ruipérez Oya
 *   Anthony Leon
 */
import { FastifySchema } from 'fastify';
import {
  BaseErrorSchemaPart,
  DetailedErrorSchemaPart,
} from './common.schemas.js';

export const AuthCallbackSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'OAuth2 Callback',
  description: `
    Handles the OAuth2 callback, receiving the 'code' from the provider.
    Exchanges the code for access, refresh, and id tokens, sets them as HTTP-only cookies
    (id_token, access_token, refresh_token), and redirects to the frontend URL.
  `,
  querystring: {
    type: 'object',
    properties: {
      code: {
        type: 'string',
        description: 'Authorization code returned by the OAuth2 provider',
      },
    },
    required: ['code'],
  },
  response: {
    200: {
      type: 'null',
      description: `
        Indicates successful authentication: sets HTTP-only cookies for id_token,
        access_token, and refresh_token (if provided), and redirects to the frontend URL
        (configured via FRONTEND_URL or defaults to '/').
      `,
      headers: {
        'set-cookie': {
          type: 'string',
          description:
            'Sets cookies for id_token, access_token, and refresh_token',
          examples: [
            'id_token=...; Path=/; HttpOnly; Secure; SameSite=Lax',
            'access_token=...; Path=/; HttpOnly; Secure; SameSite=Lax',
            'refresh_token=...; Path=/; HttpOnly; Secure; SameSite=Lax',
          ],
        },
        location: {
          type: 'string',
          description: 'Redirect URL to the frontend',
          examples: ['https://frontend.com', '/'],
        },
      },
    },
    400: {
      ...BaseErrorSchemaPart,
      description: 'Missing or invalid "code" parameter.',
      examples: [{ error: 'Missing authorization code' }],
    },
    500: {
      ...DetailedErrorSchemaPart,
      description: 'Failed to exchange authorization code or internal error.',
      examples: [
        {
          error: 'Failed to exchange authorization code',
          detail: 'Invalid code',
        },
      ],
    },
  },
};
