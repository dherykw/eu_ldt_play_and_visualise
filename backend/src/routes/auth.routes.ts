import { FastifyInstance } from 'fastify';
import { callback, getLoginUrl, getUser } from '@controllers/auth.controller';
import { AuthCallbackSchema } from '@schemas/auth/callback.schema.ts';
import { AuthLoginUrlSchema } from '@schemas/auth/loginUrl.schema.ts';
import { AuthUserSchema } from '@schemas/auth/user.schema.ts';

export async function authRoutes(server: FastifyInstance) {
  server.get('/auth', { schema: AuthUserSchema }, (request, reply) =>
    getUser(request, reply, server)
  );

  server.get(
    '/auth/login-url',
    { schema: AuthLoginUrlSchema },
    (request, reply) => getLoginUrl(request, reply, server)
  );

  server.get(
    '/auth/callback',
    { schema: AuthCallbackSchema },
    (request, reply) => callback(request, reply, server)
  );
}
