import { FastifyInstance } from 'fastify';
import fastifyOAuth2 from '@fastify/oauth2';
import fp from 'fastify-plugin';

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(fastifyOAuth2, {
    name: 'oauth2',
    scope: ['openid', 'profile', 'email'],
    credentials: {
      client: {
        id: process.env.CLIENT_ID ?? '<CLIENT_ID>',
        secret: process.env.CLIENT_SECRET ?? '<CLIENT_SECRET>',
      },
    },
    startRedirectPath: '/api/auth/login',
    callbackUri: process.env.CALLBACK_URL ?? '<CALLBACK_URL>',
    discovery: {
      issuer: process.env.OAUTH_ISSUER ?? '<OAUTH_ISSUER>',
    },
  });
});
