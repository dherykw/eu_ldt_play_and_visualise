import { FastifyInstance } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fp from 'fastify-plugin';

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(fastifyCookie, {
    secret: process.env.COOKIE_SECRET,
    parseOptions: { httpOnly: true, secure: true, sameSite: 'lax' },
  });
});
