// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
const localeMap: { [key: string]: string } = {
  en: 'en-GB',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
};

export function getLocaleFromAccessToken(accessToken: string): string {
  try {
    const payload = JSON.parse(
      Buffer.from(accessToken.split('.')[1], 'base64').toString()
    );
    const langCode = payload?.locale?.substring(0, 2);
    return localeMap[langCode] ?? 'en-GB';
  } catch {
    return 'en-GB';
  }
}

interface TokenDates {
  createdAt: number;
  expiresAt: number;
}

export function getTokenDates(accessToken: string): TokenDates | null {
  try {
    const payload = JSON.parse(atob(accessToken.split('.')[1]));
    if (
      !payload ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    return {
      createdAt: payload.iat,
      expiresAt: payload.exp,
    };
  } catch {
    return null;
  }
}

export function getRefreshInterval(accessToken: string): number {
  const tokenDates = getTokenDates(accessToken);
  let refreshInterval = 1000 * 60 * 5; // Default to 5 minutes
  if (tokenDates) {
    const { createdAt, expiresAt } = tokenDates;
    const totalValiditySeconds = expiresAt - createdAt;
    const refreshThresholdSeconds = totalValiditySeconds * 0.8;
    refreshInterval = Math.max(1000 * 60, refreshThresholdSeconds * 1000);
  }
  return refreshInterval;
}

export function getAzpFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString()
    );
    return payload?.azp ?? null;
  } catch {
    return null;
  }
}
