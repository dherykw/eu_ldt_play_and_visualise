import {
  callback,
  getLoginUrl,
  getUser,
  refreshToken,
} from '@controllers/auth.controller';
import { AuthCallbackSchema } from '@schemas/auth/callback.schema';
import { AuthLoginUrlSchema } from '@schemas/auth/loginUrl.schema';
import { AuthUserSchema } from '@schemas/auth/user.schema';
import { FastifyInstance } from 'fastify';
import { RefreshTokenSchema } from '../validation/auth.schema';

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

  server.post(
    '/auth/refresh-token',
    {
      schema: RefreshTokenSchema,
    },
    (request, reply) => refreshToken(request, reply, server)
  );
}
