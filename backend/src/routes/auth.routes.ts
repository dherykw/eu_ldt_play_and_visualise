import { FastifyInstance } from 'fastify';

export async function authRoutes(server: FastifyInstance) {
  server.get('/auth', async (request, reply) => {
    try {
      const token = request.cookies.access_token;
      if (!token) {
        return reply.status(401).send({ error: 'Unauthorized' });
      }

      const user = await server.oauth2.userinfo(token);
      return reply.send(user);
    } catch (error) {
      request.log.error(error);
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  server.get('/auth/login-url', async (request, reply) => {
    try {
      const loginUrl = await server.oauth2.generateAuthorizationUri(
        request,
        reply
      );
      return reply.send(loginUrl);
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({ error: 'Authentication failed' });
    }
  });

  server.get('/auth/callback', async (request, reply) => {
    const { code } = request.query as { code: string };
    if (!code) return reply.status(400).send({ error: 'No code provided' });

    try {
      const tokenResponse =
        await server.oauth2.getAccessTokenFromAuthorizationCodeFlow(request);
      reply.setCookie('access_token', tokenResponse.token.access_token, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });

      return reply.redirect(process.env.FRONTEND_URL ?? '');
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({ error: 'Authentication failed' });
    }
  });
}
