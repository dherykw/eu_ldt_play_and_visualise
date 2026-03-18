// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Luis Aviles
 *   Anthony Leon
 */
import {
  callback,
  getLoginUrl,
  getUser,
  logout,
  refreshToken,
} from '@controllers/auth.controller.js';
import { AuthCallbackSchema } from '@schemas/auth/callback.schema.js';
import { AuthLoginUrlSchema } from '@schemas/auth/loginUrl.schema.js';
import { AuthLogoutSchema } from '@schemas/auth/logout.schema.js';
import { AuthUserSchema } from '@schemas/auth/user.schema.js';
import { FastifyInstance } from 'fastify';
import { RefreshTokenSchema } from '../schemas/auth/auth.schema.js';

export async function authRoutes(server: FastifyInstance) {
  server.get('/getUser', { schema: AuthUserSchema }, (request, reply) =>
    getUser(request, reply)
  );

  server.get(
    '/auth/login-url',
    { schema: AuthLoginUrlSchema },
    (request, reply) => getLoginUrl(request, reply)
  );

  server.get(
    '/auth/callback',
    { schema: AuthCallbackSchema },
    (request, reply) => callback(request, reply)
  );

  server.post(
    '/auth/refresh-token',
    {
      schema: RefreshTokenSchema,
    },
    (request, reply) => refreshToken(request, reply)
  );

  server.post('/auth/logout', { schema: AuthLogoutSchema }, (request, reply) =>
    logout(request, reply)
  );
}
