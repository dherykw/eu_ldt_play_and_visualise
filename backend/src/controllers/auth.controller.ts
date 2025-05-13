import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { AuthProvider } from '../interfaces/auth-provider.interface';
import { KeycloakAuthProvider } from '../providers/keycloak-local.provider';

const authProvider: AuthProvider = new KeycloakAuthProvider();

export async function getUser(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  const accessToken = request.cookies.access_token;

  if (!accessToken) {
    return reply
      .code(401)
      .send({ error: 'Access token is missing or expired' });
  }

  try {
    const userInfo = await authProvider.getUserInfo(accessToken);

    return reply.code(200).send(userInfo);
  } catch (err: any) {
    console.error('Error fetching user info:', err);
    return reply
      .code(500)
      .send({ error: 'Failed to fetch user info', detail: err.message });
  }
}

export async function getLoginUrl(
  request: FastifyRequest,
  reply: FastifyReply,
  server: FastifyInstance
) {
  try {
    const loginUrl = await authProvider.getLoginUrl();

    return reply.code(200).send({ loginUrl });
  } catch (error: any) {
    console.error('Error generating login URL:', error);
    return reply
      .code(500)
      .send({ error: 'Failed to generate login URL', detail: error.message });
  }
}

export async function callback(request: FastifyRequest, reply: FastifyReply) {
  const { code } = request.query as { code: string };

  if (!code) {
    return reply.code(400).send({ error: 'Missing authorization code' });
  }

  try {
    const tokens = await authProvider.exchangeCodeForTokens(code);

    if (tokens.idToken) {
      reply.setCookie('id_token', tokens.idToken, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    if (tokens.accessToken) {
      reply.setCookie('access_token', tokens.accessToken, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    if (tokens.refreshToken) {
      reply.setCookie('refresh_token', tokens.refreshToken, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    return reply.redirect(process.env.FRONTEND_URL ?? '/');
  } catch (err: any) {
    console.error('Error exchanging authorization code for tokens:', err);
    return reply.code(500).send({
      error: 'Failed to exchange authorization code',
      detail: err.message,
    });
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
