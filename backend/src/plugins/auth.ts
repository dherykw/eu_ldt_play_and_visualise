import fp from 'fastify-plugin';
import { FastifyInstance, FastifyRequest } from 'fastify';
import { IAuthReply } from './auth.interfaces.js';
import { authProvider } from '../providers/provider-resolver.js';

export default fp(async (fastify: FastifyInstance) => {
  fastify.decorate(
    'authorizeRoles',
    (allowedRoles: string[]) =>
      async (request: FastifyRequest, reply: IAuthReply) => {
        const token =
          request.cookies?.access_token ??
          request.headers.authorization?.split(' ')[1];

        if (!token) {
          return reply.code(401).send({ error: 'Missing token' });
        }

        try {
          const { roles } = await authProvider.getUserInfo(token);

          const hasAccess = allowedRoles.some((role) => roles.includes(role));
          if (!hasAccess) {
            return reply
              .code(403)
              .send({ error: 'Forbidden: insufficient permissions' });
          }
        } catch (err) {
          return reply.code(401).send({ error: `Unauthorized: ${err}` });
        }
        return undefined;
      }
  );
});
