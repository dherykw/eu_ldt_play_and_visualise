import { FastifyInstance } from 'fastify';
import { CookiesPolicyController } from '../controllers/cookies-policy.controller';
import { CreateUserCookiesPolicySchema } from '../validation/cookies-policy.schema';

export async function CookiesPolicyRoutes(server: FastifyInstance) {
  server.post(
    '/users/cookiePolicy',
    {
      schema: {
        tags: ['Cookies Policy'],
        summary: 'Saves the cookie policy accepted by the user',
        description:
          'This endpoint saves the cookie policy accepted by the user',
        body: CreateUserCookiesPolicySchema.body,
        response: CreateUserCookiesPolicySchema.response,
      },
    },
    CookiesPolicyController.createUserCookiesPolicy
  );
}
