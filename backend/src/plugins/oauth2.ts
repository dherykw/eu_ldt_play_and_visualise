import fastifyOAuth2, { OAuth2Namespace } from '@fastify/oauth2';
import fp from 'fastify-plugin';

export default fp(async (fastify) => {
  const clientId = process.env.CLIENT_ID;
  const clientSecret = process.env.CLIENT_SECRET;
  const callbackUrl = process.env.CALLBACK_URL;
  const oauthIssuer = process.env.OAUTH_ISSUER;

  if (!clientId || !clientSecret || !callbackUrl || !oauthIssuer) {
    fastify.log.error('Missing required OAuth2 configuration');
    throw new Error('OAuth2 configuration is incomplete');
  }

  await fastify.register(fastifyOAuth2, {
    name: 'oauth2',
    scope: ['openid', 'profile', 'email'],
    credentials: {
      client: {
        id: clientId,
        secret: clientSecret,
      },
    },
    startRedirectPath: '/api/auth/login',
    callbackUri: callbackUrl,
    discovery: {
      issuer: oauthIssuer,
    },
  });
});

declare module 'fastify' {
  // eslint-disable-next-line no-unused-vars
  interface FastifyInstance {
    oauth2: OAuth2Namespace;
  }
}
