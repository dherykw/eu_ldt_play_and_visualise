import { FastifyInstance } from 'fastify';
import {
  createUserCookiesPolicy,
  findCookiePolicyByUserId,
} from '../controllers/cookies-policy.controller.js';
import {
  CreateUserCookiesPolicySchema,
  GetUserCookiesPolicySchema,
} from '../validation/cookies-policy.schema.js';

export async function CookiesPolicyRoutes(server: FastifyInstance) {
  server.post(
    '/cookies/cookiePolicy',
    {
      schema: CreateUserCookiesPolicySchema,
    },
    createUserCookiesPolicy
  );

  server.get(
    '/cookies/cookiePolicy/:userId',
    {
      schema: GetUserCookiesPolicySchema,
    },
    findCookiePolicyByUserId
  );
}
