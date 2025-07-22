import { findAllCookies } from '@controllers/cookies.controller.js';
import { getCookiesSchema } from '@schemas/cookies.schema.js';
import { FastifyInstance } from 'fastify';

export async function CookiesRoutes(server: FastifyInstance) {
  server.get(
    '/cookies',
    {
      // preHandler: [
      //   server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      // ],
      schema: getCookiesSchema,
    },
    findAllCookies
  );
}
