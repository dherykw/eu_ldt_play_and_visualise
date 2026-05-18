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
import {
  clearAuthCookies,
  extractTokensFromRequest,
  getUserPermission,
  performLogout,
  setAuthCookies,
} from '../services/auth-back.service.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { getRefreshInterval } from '../utils/jwt.utils.js';
import { getUserPermissions } from '../utils/access.utils.js';

const FILE = 'auth.controller.ts';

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

    userInfo.permissions = getUserPermissions(userInfo);
    userInfo.roles = roles;

    return reply.code(200).send(userInfo);
  } catch (err: any) {
    if (err.message?.includes('Failed to fetch user info')) {
      request.raw.context!.errorMessage = err.message;
      clearAuthCookies(reply, process.env.COOKIE_DOMAIN, request.cookies);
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
    serializeErrorForLogging(request, err);
    if (String(err).toLocaleLowerCase().includes('code not valid')) {
      return reply
        .code(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Missing authorization code' });
    }
    return reply
      .code(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .send({ error: 'Invalid auth configuration' });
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
      await performLogout(tokens.idToken);
    } catch (err: any) {
      request.log.error('Error during logout after unauthorized user:', err);
    }
    return reply.redirect(`${process.env.FRONTEND_URL}/403`);
  }

  try {
    setAuthCookies(reply, tokens, process.env.COOKIE_DOMAIN);
  } catch (err: any) {
    request.log.error('Error setting cookies: ', err);
    return getLoginUrl(request, reply);
  }

  const frontendUrl = new URL(process.env.FRONTEND_URL ?? '/');
  frontendUrl.searchParams.set('auth', 'success');
  return reply.redirect(frontendUrl.toString());
}

export async function refreshToken(
  request: FastifyRequest,
  reply: FastifyReply
) {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'refreshToken';
  try {
    const { refreshToken: refreshTokenReceived } =
      extractTokensFromRequest(request);

    if (!refreshTokenReceived) {
      request.raw.context!.errorMessage = 'Refresh token is missing';
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Refresh token is missing' });
    }

    const tokens = await authProvider.refreshToken(refreshTokenReceived);

    setAuthCookies(reply, tokens, process.env.COOKIE_DOMAIN);

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      message: getRefreshInterval(tokens.accessToken),
      refresh_token: tokens.refreshToken ?? undefined,
      id_token: tokens.idToken ?? undefined,
    });
  } catch (error: any) {
    serializeErrorForLogging(request, error);
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Failed to refresh token' });
  }
}

export async function logout(request: FastifyRequest, reply: FastifyReply) {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'logout';

  let isLoggedOut = false;
  let logoutError = 'Failed to log out user';

  clearAuthCookies(reply, process.env.COOKIE_DOMAIN, request.cookies);

  let useCookieLogout: boolean | undefined;

  if (request.headers?.authorization) {
    const idTokenFromHeader = extractTokensFromRequest(request).idToken;
    if (idTokenFromHeader) {
      try {
        await authProvider.logout(idTokenFromHeader);
        useCookieLogout = false;
        isLoggedOut = true;
      } catch (error) {
        logoutError = String(error);
        useCookieLogout = true;
      }
    }
  } else {
    useCookieLogout = true;
  }

  if (useCookieLogout && request.cookies?.id_token === undefined) {
    request.raw.context!.errorMessage = 'ID token is missing';
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'ID token is missing, cannot log out' });
  }

  if (useCookieLogout && request.cookies?.id_token !== undefined) {
    try {
      await authProvider.logout(request.cookies.id_token);
      isLoggedOut = true;
    } catch (error) {
      logoutError = String(error);
      isLoggedOut = false;
    }
  }

  if (isLoggedOut) {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Logged out successfully' });
  } else {
    request.raw.context!.errorMessage = logoutError;
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
      .send({ error: 'Failed to log out user' });
  }
}
