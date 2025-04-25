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

    if (tokenResponse.token.refresh_token) {
      reply.setCookie('refresh_token', tokenResponse.token.refresh_token, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    return reply.redirect(process.env.FRONTEND_URL ?? '');
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Authentication failed' });
  }
}

export async function refreshToken(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const refreshTokenCookie = request.cookies.refresh_token;
    if (!refreshTokenCookie) {
      return reply.status(401).send({ error: 'No refresh token found' });
    }

    const tokenEndpoint = process.env.OAUTH2_TOKEN_URL!;
    const clientId = process.env.OAUTH2_CLIENT_ID;
    const clientSecret = process.env.OAUTH2_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return reply
        .status(500)
        .send({ error: 'OAuth2 client ID or secret is missing' });
    }

    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshTokenCookie,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new Error('Failed to refresh token');
    }

    const tokenResponse = await response.json();

    reply.setCookie('access_token', tokenResponse.access_token, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    if (tokenResponse.refresh_token) {
      reply.setCookie('refresh_token', tokenResponse.refresh_token, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Token refreshed' });
  } catch (error) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Failed to refresh token' });
  }
}
