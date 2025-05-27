import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { AuthProvider } from '../interfaces/auth-provider.interface';

import { IdentityManagementAuthProvider } from '../providers/identity-management.provider';
import { KeycloakAuthProvider } from '../providers/keycloak-local.provider';

const authProvider: AuthProvider =
  process.env.AUTH_PROVIDER === 'TOOL5'
    ? new IdentityManagementAuthProvider()
    : new KeycloakAuthProvider();

export async function getUser(request: FastifyRequest, reply: FastifyReply) {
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
    request.log.error({ err }, 'Error fetching user info');
    return reply
      .code(500)
      .send({ error: 'Failed to fetch user info', detail: err.message });
  }
}

export async function getLoginUrl(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const loginUrl = await authProvider.getLoginUrl();

    return reply.redirect(loginUrl);
  } catch (error: any) {
    request.log.error('Error generating login URL:', error);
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

    const decoded = request.server.jwt.decode(tokens.accessToken);
    console.log('Decoded Access Token:', decoded);
    console.log('Roles tool1:', JSON.stringify(decoded));

    const accountRoles = decoded?.resource_access?.tool1?.roles;
    console.log('Roles de account:', accountRoles);

    // if (
    //   !Array.isArray(accountRoles) ||
    //   !accountRoles.some(
    //     (role: string) =>
    //       role.toLowerCase() === 'user' || role.toLowerCase() === 'admin'
    //   )
    // ) {
    //   console.log('User does not have required role');
    //   request.log.warn('User does not have required role');
    //   return reply.code(403).send({ error: 'Forbidden: insufficient role' });
    // }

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
    request.log.error('Error exchanging authorization code for tokens:', err);
    return reply.redirect(`${process.env.FRONTEND_URL}/500`);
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

    const tokens = await authProvider.refreshToken(refreshTokenCookie);

    reply.setCookie('access_token', tokens.accessToken, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    if (tokens.refreshToken) {
      reply.setCookie('refresh_token', tokens.refreshToken, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    if (tokens.idToken) {
      reply.setCookie('id_token', tokens.idToken, {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Token refreshed' });
  } catch (error: any) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Failed to refresh token', detail: error.message });
  }
}

export async function logout(request: FastifyRequest, reply: FastifyReply) {
  const idToken = request.cookies.id_token;

  if (!idToken) {
    return reply
      .status(400)
      .send({ error: 'ID token is missing, cannot log out' });
  }

  try {
    await authProvider.logout(idToken);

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

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Logged out successfully' });
  } catch (err: any) {
    request.log.error('Error logging out:', err);
    return reply
      .status(500)
      .send({ error: 'Failed to log out', detail: err.message });
  }
}
