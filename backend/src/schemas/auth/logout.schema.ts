// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import { FastifySchema } from 'fastify';
import {
  BaseErrorSchemaPart,
  DetailedErrorSchemaPart,
  SuccessMessageSchemaPart,
} from './common.schemas.js';

export const AuthLogoutSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Logout user',
  description: `
    Ends the user session by clearing authentication cookies (access_token, refresh_token, id_token)
    and revoking the session with the OAuth2 provider.
  `,
  response: {
    200: {
      ...SuccessMessageSchemaPart,
      description: `
        Indicates successful logout: clears HTTP-only cookies for access_token, refresh_token,
        and id_token, and returns a success message.
      `,
      properties: {
        message: {
          type: 'string',
          description: 'Confirmation of successful logout',
        },
      },
      examples: [{ message: 'Logged out successfully' }],
      headers: {
        'set-cookie': {
          type: 'string',
          description:
            'Clears cookies for access_token, refresh_token, and id_token',
          examples: [
            'access_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
            'refresh_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
            'id_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
          ],
        },
      },
    },
    400: {
      ...BaseErrorSchemaPart,
      description: 'Missing ID token cookie.',
      examples: [{ error: 'ID token is missing, cannot log out' }],
    },
    500: {
      ...DetailedErrorSchemaPart,
      description: 'Error during logout or token revocation.',
      examples: [
        {
          error: 'Failed to log out',
          detail: 'Invalid ID token',
        },
      ],
    },
  },
};
