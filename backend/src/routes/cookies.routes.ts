import { CookiesController } from '@controllers/cookies.controller.js';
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
