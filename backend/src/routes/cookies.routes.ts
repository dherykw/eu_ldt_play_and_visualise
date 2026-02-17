// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Victor J. Ruiperez
 */
import { findAllCookies } from '@controllers/cookies.controller.js';
import { getCookiesSchema } from '@schemas/cookies.schema.js';
import { FastifyInstance } from 'fastify';
import { Roles } from '../types/roles.enum.js';

export async function CookiesRoutes(server: FastifyInstance) {
  server.get(
    '/cookies',
    {
      preValidation: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: getCookiesSchema,
    },
    findAllCookies
  );
}
