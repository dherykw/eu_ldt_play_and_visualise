// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
export const RefreshTokenSchema = {
  summary: 'Refresh User Session',
  description: 'Resresh user session using refresh acess_token',
  tags: ['Auth'],
  response: {
    200: {
      description: 'Token refreshed successfully',
      type: 'object',
      properties: {
        message: { type: 'string' },
        refresh_token: { type: 'string' },
        id_token: { type: 'string' },
      },
    },
    401: {
      description: 'Unauthorized',
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
    500: {
      description: 'Internal Server Error',
      type: 'object',
      properties: {
        error: { type: 'string' },
      },
    },
  },
};
