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
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import {
  getLocaleFromAccessToken,
  getRefreshInterval,
} from '../utils/jwt.utils.js';

const FILE = 'auth.controller.ts';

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

export async function getUser(request: FastifyRequest, reply: FastifyReply) {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'getUser';
  const accessToken = request.cookies.access_token;

  if (!accessToken) {
    request.raw.context!.errorMessage = 'Access token is missing or expired';
    return reply
      .code(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Access token is missing or expired' });
  }

  try {
    const { userInfo, roles } = await authProvider.getUserInfo(accessToken);

    userInfo.roles = roles;

    return reply.code(200).send(userInfo);
  } catch (err: any) {
    if (err.message?.includes('Failed to fetch user info')) {
      request.raw.context!.errorMessage = err.message;
      return reply
        .code(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Failed to fetch user info' });
    }

    serializeErrorForLogging(request, err);
    return reply.code(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'An unexpected error occurred while retrieving user info',
    });
  }
}

export async function getLoginUrl(
  request: FastifyRequest,
  reply: FastifyReply
) {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'getLoginUrl';
  try {
    const loginUrl = await authProvider.getLoginUrl();

    return reply.redirect(loginUrl);
  } catch (error: any) {
    serializeErrorForLogging(request, error);
    return reply
      .code(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Failed to generate login URL' });
  }
}

export async function callback(request: FastifyRequest, reply: FastifyReply) {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'callback';
  const { code } = request.query as { code: string };

  if (!code) {
    request.raw.context!.errorMessage = 'Missing authorization code';
    return reply
      .code(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'Missing authorization code' });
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
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'refreshToken';
  try {
    let refreshTokenReceived = request.cookies.refresh_token;
    const authHeader = request.headers?.authorization;
    if (authHeader) {
      const refreshTokenMatch = /refresh_token=([^;]+)/.exec(authHeader);
      if (refreshTokenMatch?.[1]) {
        refreshTokenReceived = refreshTokenMatch[1];
      }
    }
    if (!refreshTokenReceived) {
      request.raw.context!.errorMessage = 'Refresh token is missing';
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Refresh token is missing' });
    }

    const tokens = await authProvider.refreshToken(refreshTokenReceived);

    reply.setCookie('access_token', tokens.accessToken, getCookieOptions());

    if (tokens.refreshToken) {
      reply.setCookie('refresh_token', tokens.refreshToken, getCookieOptions());
    }

    if (tokens.idToken) {
      reply.setCookie('id_token', tokens.idToken, getCookieOptions());
    }

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      message: getRefreshInterval(tokens.accessToken),
      refresh_token: tokens.refreshToken ?? undefined,
      id_token: tokens.idToken ?? undefined,
    });
  } catch (error: any) {
    serializeErrorForLogging(request, error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Failed to refresh token' });
  }
}

export async function logout(request: FastifyRequest, reply: FastifyReply) {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'logout';
  let idToken = request.cookies.id_token;
  const authHeader = request.headers?.authorization;
  if (authHeader) {
    const idTokenMatch = /id_token=([^;]+)/.exec(authHeader);
    if (idTokenMatch?.[1]) {
      idToken = idTokenMatch[1];
    }
  }

  if (!idToken) {
    request.raw.context!.errorMessage = 'ID token is missing';
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'ID token is missing, cannot log out' });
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
    if (err.message?.includes('Failed to logout')) {
      request.raw.context!.errorMessage = err.message;
      return reply
        .code(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Failed to logout' });
    }

    serializeErrorForLogging(request, err);
    return reply.code(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'An unexpected error occurred while logging out',
    });
  }
}
