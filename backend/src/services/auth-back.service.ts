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

const MAX_COOKIE_SIZE = 3900;

function setChunkedCookie(
  reply: FastifyReply,
  name: string,
  value: string,
  options: CookieOptions
): void {
  if (value.length <= MAX_COOKIE_SIZE) {
    reply.setCookie(name, value, options);
    return;
  }

  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += MAX_COOKIE_SIZE) {
    chunks.push(value.slice(i, i + MAX_COOKIE_SIZE));
  }

  reply.setCookie(`${name}_count`, String(chunks.length), options);
  for (let i = 0; i < chunks.length; i++) {
    reply.setCookie(`${name}_${i}`, chunks[i], options);
  }
}

function clearChunkedCookie(
  reply: FastifyReply,
  name: string,
  options: CookieOptions,
  cookies: Record<string, string | undefined>
): void {
  reply.clearCookie(name, options);

  const countStr = cookies[`${name}_count`];
  if (countStr) {
    const count = Number.parseInt(countStr, 10);
    reply.clearCookie(`${name}_count`, options);
    for (let i = 0; i < count; i++) {
      reply.clearCookie(`${name}_${i}`, options);
    }
  }
}

export function reassembleAccessToken(
  cookies: Record<string, string | undefined>
): string | undefined {
  if (cookies.access_token) {
    return cookies.access_token;
  }

  const countStr = cookies.access_token_count;
  if (!countStr) {
    return undefined;
  }

  const count = Number.parseInt(countStr, 10);
  if (!Number.isFinite(count) || count <= 0 || count > 20) {
    return undefined;
  }

  const chunks: string[] = [];
  for (let i = 0; i < count; i++) {
    const chunk = cookies[`access_token_${i}`];
    if (!chunk) {
      return undefined;
    }
    chunks.push(chunk);
  }

  return chunks.join('');
}

export function setAccessTokenCookie(
  reply: FastifyReply,
  accessToken: string,
  cookieDomain: string | undefined
): void {
  setChunkedCookie(reply, 'access_token', accessToken, getCookieOptions(true, undefined));
  if (cookieDomain) {
    setChunkedCookie(reply, 'access_token', accessToken, getCookieOptions(true, cookieDomain));
  }
}

export function clearAccessTokenCookie(
  reply: FastifyReply,
  cookieDomain: string | undefined,
  cookies: Record<string, string | undefined> = {}
): void {
  clearChunkedCookie(reply, 'access_token', getCookieOptions(true, undefined), cookies);
  if (cookieDomain) {
    clearChunkedCookie(reply, 'access_token', getCookieOptions(true, cookieDomain), cookies);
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
  cookieDomain: string | undefined,
  cookies: Record<string, string | undefined> = {}
): void {
  clearAccessTokenCookie(reply, cookieDomain, cookies);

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
  cookieDomain?: string,
  cookies: Record<string, string | undefined> = {}
): Promise<void> {
  await authProvider.logout(idToken);

  if (reply) {
    clearAuthCookies(reply, cookieDomain, cookies);
  }
}
