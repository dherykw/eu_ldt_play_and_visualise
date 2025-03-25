import { OAuth2Namespace } from '@fastify/oauth2';

declare module 'fastify' {
  interface FastifyInstance {
    oauth2: OAuth2Namespace;
  }
}
