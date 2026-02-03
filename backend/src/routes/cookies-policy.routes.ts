// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Pablo Bruixola
 */
import { FastifyInstance } from 'fastify';
import {
  createUserCookiesPolicy,
  findCookiePolicyByUserId,
  updateUserCookiesPolicy,
} from '../controllers/cookies-policy.controller.js';
import {
  CreateUserCookiesPolicySchema,
  GetUserCookiesPolicySchema,
  UpdateUserCookiesPolicySchema,
} from '../schemas/cookies-policy.schema.js';
import { CookiePolicyRoute } from '../types/cookie.types.js';
import { Roles } from '../types/roles.enum.js';

export async function CookiesPolicyRoutes(server: FastifyInstance) {
  server.post<CookiePolicyRoute>(
    '/cookies/cookiePolicy',
    {
      preHandler: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: CreateUserCookiesPolicySchema,
    },
    createUserCookiesPolicy
  );

  server.get<CookiePolicyRoute>(
    '/cookies/cookiePolicy/:userId',
    {
      // preHandler: [
      //   server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      // ],
      schema: GetUserCookiesPolicySchema,
    },
    findCookiePolicyByUserId
  );

  server.put<CookiePolicyRoute>(
    '/cookies/cookiePolicy',
    {
      preHandler: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: UpdateUserCookiesPolicySchema,
    },
    updateUserCookiesPolicy
  );
}
