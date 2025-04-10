import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { User } from '../types/user.model';

export async function getUser(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    const token = request.cookies.access_token;

    if (!token) {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Unauthorized' });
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

  if (!code) {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'No code provided' });
  }

  try {
    const tokenResponse =
      await server.oauth2.getAccessTokenFromAuthorizationCodeFlow(request);

    reply.setCookie('access_token', tokenResponse.token.access_token, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    if (tokenResponse.token.id_token) {
      reply.setCookie('id_token', tokenResponse.token.id_token, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    reply.clearCookie('oauth2-code-verifier', { path: '/' });
    reply.clearCookie('oauth2-redirect-state', { path: '/' });

    return reply.redirect(process.env.FRONTEND_URL ?? '');
  } catch (error) {
    request.log.error(error);

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Authentication failed' });
  }
}

export async function logout(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  const idToken = request.cookies.id_token;

  const keycloakIssuer = process.env.OAUTH2_OAUTH_ISSUER!;
  const clientId = process.env.OAUTH2_CLIENT_ID!;
  const clientSecret = process.env.OAUTH2_CLIENT_SECRET!;

  if (idToken) {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      id_token_hint: idToken,
    });

    try {
      const response = await fetch(
        `${keycloakIssuer}/protocol/openid-connect/logout`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        }
      );

      if (!response.ok) {
        request.log.warn(
          `Failure to revoke token: ${response.status} ${response.statusText}`
        );

        return reply
          .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
          .send({
            message: 'Error revoking session, please try again later.',
          });
      }
    } catch (err) {
      request.log.error('Error logging out', err);

      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
        .send({
          message: 'Error logging out, please try again later.',
        });
    }
  }

  reply.clearCookie('access_token', {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });

  reply.clearCookie('id_token', {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });

  const loginUrl = await server.oauth2.generateAuthorizationUri(request, reply);
  return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(loginUrl);
}
