import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { User } from '../types/user.model.ts';

export async function getUser(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    const token = request.cookies.access_token;
    if (!token) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    const user = (await server.oauth2.userinfo(token)) as User;
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(user);
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Unauthorized' });
  }
}

export async function getLoginUrl(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    const loginUrl = await server.oauth2.generateAuthorizationUri(
      request,
      reply
    );
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(loginUrl);
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Authentication failed' });
  }
}

export async function callback(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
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
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Authentication failed' });
  }
}
