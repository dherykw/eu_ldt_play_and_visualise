// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Victor J. Ruiperez
 *   Anthony Leon
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { authProvider } from '../providers/provider-resolver.js';
import { Roles } from '../types/roles.enum.js';
import { getLocaleFromAccessToken } from '../utils/jwt.utils.js';

export interface TokenExtractionResult {
  refreshToken?: string;
  idToken?: string;
}

export interface CookieOptions {
  path: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax' | 'strict' | 'none';
  priority: 'low' | 'medium' | 'high';
  domain?: string;
}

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

export function extractTokensFromRequest(
  request: FastifyRequest
): TokenExtractionResult {
  const result: TokenExtractionResult = {
    refreshToken: request.cookies.refresh_token,
    idToken: request.cookies.id_token,
  };

  const authHeader = request.headers?.authorization;
  if (authHeader) {
    const refreshTokenMatch = /refresh_token=([^;]+)/.exec(authHeader);
    if (refreshTokenMatch?.[1]) {
      result.refreshToken = refreshTokenMatch[1];
    }

    const idTokenMatch = /id_token=([^;]+)/.exec(authHeader);
    if (idTokenMatch?.[1]) {
      result.idToken = idTokenMatch[1];
    }
  }

  return result;
}

export function getCookieOptions(
  httpOnly: boolean,
  cookieDomain: string | undefined
): CookieOptions {
  const options: CookieOptions = {
    path: '/',
    httpOnly,
    secure: !process.env.ENABLE_INSECURE_COOKIE,
    sameSite: 'lax',
    priority: 'high',
  };

  if (cookieDomain) {
    options.domain = cookieDomain;
  }

  return options;
}

export function setAccessTokenCookie(
  reply: FastifyReply,
  accessToken: string,
  cookieDomain: string | undefined
): void {
  reply.setCookie(
    'access_token',
    accessToken,
    getCookieOptions(true, undefined)
  );
  if (cookieDomain) {
    reply.setCookie(
      'access_token',
      accessToken,
      getCookieOptions(true, cookieDomain)
    );
  }
}

export function clearAccessTokenCookie(
  reply: FastifyReply,
  cookieDomain: string | undefined
): void {
  reply.clearCookie('access_token', getCookieOptions(true, undefined));
  if (cookieDomain) {
    reply.clearCookie('access_token', getCookieOptions(true, cookieDomain));
  }
}

export function setAuthCookies(
  reply: FastifyReply,
  tokens: {
    accessToken: string;
    refreshToken?: string;
    idToken?: string;
  },
  cookieDomain: string | undefined
): void {
  setAccessTokenCookie(reply, tokens.accessToken, cookieDomain);

  if (tokens.refreshToken) {
    reply.setCookie(
      'refresh_token',
      tokens.refreshToken,
      getCookieOptions(true, cookieDomain)
    );
  }

  if (tokens.idToken) {
    reply.setCookie(
      'id_token',
      tokens.idToken,
      getCookieOptions(true, cookieDomain)
    );
  }

  const userLocale = getLocaleFromAccessToken(tokens.accessToken);
  reply.setCookie('i18next', userLocale, getCookieOptions(false, cookieDomain));
}

export function clearAuthCookies(
  reply: FastifyReply,
  cookieDomain: string | undefined
): void {
  clearAccessTokenCookie(reply, cookieDomain);

  reply.clearCookie('refresh_token', getCookieOptions(true, cookieDomain));

  reply.clearCookie('id_token', getCookieOptions(true, cookieDomain));

  reply.clearCookie('i18next', getCookieOptions(false, cookieDomain));
}

export async function processAuthCallback(code: string): Promise<{
  tokens: {
    accessToken: string;
    refreshToken?: string;
    idToken?: string;
  };
  authorized: boolean;
}> {
  const tokens = await authProvider.exchangeCodeForTokens(code);

  let authorized = false;
  if (tokens?.accessToken) {
    authorized = await getUserPermission(tokens.accessToken);
  }

  return {
    tokens,
    authorized,
  };
}

export async function performLogout(
  idToken: string,
  reply?: FastifyReply,
  cookieDomain?: string
): Promise<void> {
  await authProvider.logout(idToken);

  if (reply) {
    clearAuthCookies(reply, cookieDomain);
  }
}
