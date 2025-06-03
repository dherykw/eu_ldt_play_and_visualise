import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';
import { FastifyInstance } from 'fastify';
import { IAuthRequest, IAuthReply } from './auth.interfaces.js';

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
});
