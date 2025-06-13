import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';
import { FastifyInstance } from 'fastify';
import { IAuthRequest, IAuthReply } from './auth.interfaces.js';
import { authProvider } from '../providers/provider-resolver.js';

export default fp(async (fastify: FastifyInstance) => {
  fastify.register(fastifyJwt, {
    secret: process.env.JWT_SECRET as string,
  });

  fastify.decorate(
    'authenticate',
    async (request: IAuthRequest, reply: IAuthReply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.code(401).send({ error: `Unauthorized: ${err}` });
      }
    }
  );

  fastify.decorate(
    'authorizeRoles',
    (allowedRoles: string[]) =>
      async (request: IAuthRequest, reply: IAuthReply) => {
        const token =
          request.cookies?.access_token ||
          request.headers.authorization?.split(' ')[1];

        if (!token) {
          reply.code(401).send({ error: 'Missing token' });
        }

        try {
          const { roles } = await authProvider.getUserInfo(token);

          const hasAccess = allowedRoles.some((role) => roles.includes(role));
          if (!hasAccess) {
            reply
              .code(403)
              .send({ error: 'Forbidden: insufficient permissions' });
          }
        } catch (err) {
          reply.code(401).send({ error: `Unauthorized: ${err}` });
        }
      }
  );
});
