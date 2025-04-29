import {
  getLoginUrlFromProvider,
  getTokenFromCodeFlow,
  getUserFromToken,
} from '@services/auth.service';
import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';

export async function getUser(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  const user = await getUserFromToken(server, request.cookies.access_token);

  if (!user) {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Unauthorized' });
  }

  return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(user);
}

export async function getLoginUrl(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(await getLoginUrlFromProvider(request, reply, server));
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
  console.log('Callback', request.query, code);

  if (!code) {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'No code provided' });
  }

  try {
    const tokenResponse = await getTokenFromCodeFlow(request, server);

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
            error: 'Error revoking session, please try again later.',
          });
      }
    } catch (err) {
      request.log.error('Error logging out', err);

      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
        .send({
          error: 'Error logging out, please try again later.',
        });
    }
  }

  reply.clearCookie('access_token', {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });

  reply.clearCookie('refresh_token', {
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
