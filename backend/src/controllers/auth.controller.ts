// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Victor J. Ruiperez
 *   Anthony Leon
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { authProvider } from '../providers/provider-resolver.js';
import { Roles } from '../types/roles.enum.js';
import {
  getAzpFromToken,
  getLocaleFromAccessToken,
  getRefreshInterval,
} from '../utils/jwt.utils.js';

export async function getUserPermission(accessToken: string): Promise<boolean> {
  if (!accessToken) {
    throw new Error('Access token is required for permission check');
  }

  try {
    const { roles } = await authProvider.getUserInfo(accessToken);

    const allowedRoles = Object.values(Roles);

    const hasAllowedRole = roles.some((role: string) =>
      allowedRoles.includes(role as Roles)
    );

    if (!hasAllowedRole) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

const getCookieOptions = (httpOnly = true) => {
  const options: Partial<
    FastifyReply['setCookie'] extends (
      name: string,
      value: string,
      cookieOptions: infer O
    ) => any
      ? O
      : never
  > = {
    path: '/',
    httpOnly,
    secure: !process.env.ENABLE_INSECURE_COOKIE,
    sameSite: 'lax' as const,
    priority: 'high',
  };

  if (process.env.COOKIE_DOMAIN) {
    options.domain = process.env.COOKIE_DOMAIN;
  }

  return options;
};

export async function exchangeTokenIfNeeded(
  accessTokenCookie: string | undefined,
  logger: FastifyRequest['log']
): Promise<{
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
} | null> {
  if (!accessTokenCookie) {
    return null;
  }

  const tokenAzp = getAzpFromToken(accessTokenCookie);

  if (tokenAzp && tokenAzp !== process.env.OAUTH2_CLIENT_ID) {
    try {
      const tokens = await authProvider.tokenExchange(accessTokenCookie);
      return tokens;
    } catch (exchangeError) {
      logger.error(
        { error: (exchangeError as Error).message },
        `Token exchange from (${tokenAzp}) failed`
      );
      return null;
    }
  }

  return null;
}

export async function getUser(request: FastifyRequest, reply: FastifyReply) {
  const accessToken = request.cookies.access_token;

  if (!accessToken) {
    return reply
      .code(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Access token is missing or expired' });
  }

  try {
    const { userInfo, roles } = await authProvider.getUserInfo(accessToken);

    userInfo.roles = roles;

    return reply.code(200).send(userInfo);
  } catch (err: any) {
    request.log.error({ err }, 'Error fetching user info');

    if (err.message.includes('Failed to fetch user info')) {
      return reply
        .code(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Failed to fetch user info' });
    }

    return reply.code(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Internal Server Error',
      message: 'An unexpected error occurred while retrieving user info',
      detail: err.message,
    });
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
  let tokens;

  try {
    tokens = await authProvider.exchangeCodeForTokens(code);
  } catch (err: any) {
    request.log.error('Error exchanging authorization code for tokens: ', err);
    return getLoginUrl(request, reply);
  }

  let authorizedUser;
  try {
    if (tokens?.accessToken) {
      authorizedUser = await getUserPermission(tokens.accessToken);
    }
  } catch (err: any) {
    request.log.error('Error validating user permissions: ', err);
    return getLoginUrl(request, reply);
  }

  if (!authorizedUser && tokens?.idToken) {
    try {
      await authProvider.logout(tokens.idToken);
    } catch (err: any) {
      request.log.error('Error during logout after unauthorized user:', err);
    }
    return reply.redirect(`${process.env.FRONTEND_URL}/403`);
  }

  try {
    if (tokens?.idToken) {
      reply.setCookie('id_token', tokens.idToken, getCookieOptions());
    }
    if (tokens?.accessToken) {
      reply.setCookie('access_token', tokens.accessToken, getCookieOptions());
    }
    if (tokens?.refreshToken) {
      reply.setCookie('refresh_token', tokens.refreshToken, getCookieOptions());
    }
    const userLocale = getLocaleFromAccessToken(tokens.accessToken);
    reply.setCookie('i18next', userLocale, getCookieOptions(false));
  } catch (err: any) {
    request.log.error('Error setting cookies: ', err);
    return getLoginUrl(request, reply);
  }

  return reply.redirect(process.env.FRONTEND_URL ?? '/');
}

export async function refreshToken(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const refreshTokenCookie = request.cookies.refresh_token;
    const accessTokenCookie = request.cookies.access_token;
    if (!refreshTokenCookie) {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Refresh token is missing' });
    }

    let tokens;
    const exchangedTokens = await exchangeTokenIfNeeded(
      accessTokenCookie,
      request.log
    );

    if (exchangedTokens) {
      tokens = exchangedTokens;
    } else {
      tokens = await authProvider.refreshToken(refreshTokenCookie);
    }

    reply.setCookie('access_token', tokens.accessToken, getCookieOptions());

    if (tokens.refreshToken) {
      reply.setCookie('refresh_token', tokens.refreshToken, getCookieOptions());
    }

    if (tokens.idToken) {
      reply.setCookie('id_token', tokens.idToken, getCookieOptions());
    }

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: getRefreshInterval(tokens.accessToken) });
  } catch (error: any) {
    request.log.error(error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Failed to refresh token', detail: error.message });
  }
}

export async function logout(request: FastifyRequest, reply: FastifyReply) {
  let idToken = request.cookies.id_token;
  const accessTokenCookie = request.cookies.access_token;

  if (!idToken) {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'ID token is missing, cannot log out' });
  }

  const exchangedTokens = await exchangeTokenIfNeeded(
    accessTokenCookie,
    request.log
  );
  if (exchangedTokens?.idToken) {
    idToken = exchangedTokens.idToken;
  }

  try {
    await authProvider.logout(idToken);

    reply.clearCookie('access_token', getCookieOptions());

    reply.clearCookie('refresh_token', getCookieOptions());

    reply.clearCookie('id_token', getCookieOptions());

    reply.clearCookie('i18next', getCookieOptions(false));

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Logged out successfully' });
  } catch (err: any) {
    request.log.error('Error logging out:', err);

    if (err.message.includes('Failed to logout')) {
      return reply
        .code(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Failed to logout', detail: err.message });
    }

    return reply.code(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Internal Server Error',
      message: 'An unexpected error occurred while logging out',
      detail: err.message,
    });
  }
}
