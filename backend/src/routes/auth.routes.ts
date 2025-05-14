import {
  callback,
  getLoginUrl,
  getUser,
  logout,
  refreshToken,
} from '@controllers/auth.controller';
import { AuthLoginUrlSchema } from '@schemas/auth/loginUrl.schema';
import { AuthLogoutSchema } from '@schemas/auth/logout.schema';
import { AuthUserSchema } from '@schemas/auth/user.schema';
import { FastifyInstance } from 'fastify';
import { RefreshTokenSchema } from '../validation/auth.schema';
import { AuthCallbackSchema } from '@schemas/auth/callback.schema';

export async function authRoutes(server: FastifyInstance) {
  server.get('/getUser', { schema: AuthUserSchema }, (request, reply) =>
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
    (request, reply) => callback(request, reply)
  );

  server.post(
    '/auth/refresh-token',
    {
      schema: RefreshTokenSchema,
    },
    (request, reply) => refreshToken(request, reply)
  );

  server.post('/auth/logout', { schema: AuthLogoutSchema }, (request, reply) =>
    logout(request, reply)
  );
}
