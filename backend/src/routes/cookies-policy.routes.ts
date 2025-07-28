import { FastifyInstance } from 'fastify';
import {
  createUserCookiesPolicy,
  findCookiePolicyByUserId,
} from '../controllers/cookies-policy.controller.js';
import {
  CreateUserCookiesPolicySchema,
  GetUserCookiesPolicySchema,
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
}
