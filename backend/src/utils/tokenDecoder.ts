// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
export const extractUserIdFromToken = (
  authHeader?: string | string[],
  cookieHeader?: string | string[]
): string | undefined => {
  try {
    let accessToken: string | undefined;

    if (authHeader && typeof authHeader === 'string') {
      const parts = authHeader.split(' ');
      if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
        accessToken = parts[1];
      }
    }

    if (!accessToken && cookieHeader && typeof cookieHeader === 'string') {
      const match = /access_token=([^;,\s]+)/.exec(cookieHeader);
      if (match?.[1]) {
        accessToken = match[1];
      }
    }

    if (accessToken?.includes('.')) {
      const parts = accessToken.split('.');
      if (parts.length === 3) {
        const base64 = parts[1].replaceAll('-', '+').replaceAll('_', '/');
        const padded = base64.padEnd(
          base64.length + ((4 - (base64.length % 4)) % 4),
          '='
        );

        const decodedPayload = JSON.parse(
          Buffer.from(padded, 'base64').toString('utf-8')
        );
        return (
          decodedPayload.sub ??
          decodedPayload.user_id ??
          decodedPayload.preferred_username
        );
      }
    }
  } catch {
    // Silently fail for logging purposes
  }

  return undefined;
};
