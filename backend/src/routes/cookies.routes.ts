import { CookiesController } from '@controllers/cookies.controller';
import { FastifyInstance } from 'fastify';

export async function CookiesRoutes(server: FastifyInstance) {
  server.get(
    '/cookies',
    {
      //   schema: GetUserCookiesPolicySchema,
    },
    CookiesController.getCookies
  );
}
