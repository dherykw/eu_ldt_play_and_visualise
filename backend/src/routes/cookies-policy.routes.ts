import { FastifyInstance } from 'fastify';
import { CookiesPolicyController } from '../controllers/cookies-policy.controller.ts';
import {
  CreateUserCookiesPolicySchema,
  GetUserCookiesPolicySchema,
} from '../validation/cookies-policy.schema.ts';

export async function CookiesPolicyRoutes(server: FastifyInstance) {
  server.post(
    '/users/cookiePolicy',
    {
      schema: CreateUserCookiesPolicySchema,
    },
    CookiesPolicyController.createUserCookiesPolicy
  );

  server.get(
    '/users/cookiePolicy/:userId',
    {
      schema: GetUserCookiesPolicySchema,
    },
    CookiesPolicyController.getUserCookiesPolicy
  );
}
