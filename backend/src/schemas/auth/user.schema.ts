// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 *   Víctor Joaquín Ruipérez Oya
 *   Anthony Leon
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';
import {
  BaseErrorSchemaPart,
  DetailedErrorSchemaPart,
} from './common.schemas.js';

export const AuthUserSchema: FastifySchema = {
  tags: ['Auth'],
  summary: 'Get user information',
  description: `
    Returns the user information associated with the access token stored in the cookie.
    If the cookie with the access token does not exist or is invalid, responds with 401.
  `,
  response: {
    200: {
      type: 'object',
      description: 'Authenticated user information',
      properties: {
        sub: { type: 'string', description: 'Unique user identifier' },
        email_verified: {
          type: 'boolean',
          description: 'Whether the email is verified',
        },
        name: { type: 'string', description: 'Full name of the user' },
        preferred_username: {
          type: 'string',
          description: 'Preferred username',
        },
        given_name: { type: 'string', description: 'First name' },
        family_name: { type: 'string', description: 'Last name' },
        email: { type: 'string', description: 'Email address' },
        roles: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'User roles',
        },
        permissions: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'User permissions',
        },        
      },
      required: ['sub', 'email', 'email_verified', 'roles', 'permissions'],
      example:
        {
          sub: '1234567890',
          email_verified: true,
          name: 'Juan Pérez',
          preferred_username: 'juanp',
          given_name: 'Juan',
          family_name: 'Pérez',
          email: 'juan@example.com',
          roles: ['Technician'],
          permissions: ['resource_access.tool1.roles.Technician']
        },
    },
    401: {
      ...BaseErrorSchemaPart,
      description: 'Authentication error. The token is nonexistent or invalid.',
      example: { error: 'Access token is missing or expired' },
    },
    500: {
      ...DetailedErrorSchemaPart,
      description: 'Error fetching user information.',
      example: {
        error: 'Failed to fetch user info',
        detail: 'Invalid access token',
      },
    },
  },
};
