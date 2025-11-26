// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { IGetDataFromAPI } from './interfaces.js';

export type IGetUCSToken = (
  ucsUrl: string,
  getDataFromAPIImpl: IGetDataFromAPI,
  authHeaders: Record<string, string>
) => Promise<{
  csrfToken: string | null;
  ucsCookie: string | null;
  errors: string[];
}>;

export const getUCSToken: IGetUCSToken = async (
  ucsUrl: string,
  getDataFromAPIImpl: IGetDataFromAPI,
  authHeaders: Record<string, string>
) => {
  const errors: string[] = [];
  let csrfToken: string | null = null;
  let ucsCookie: string | null = null;

  if (!authHeaders.Authorization) {
    errors.push('Missing Authorization header for CSRF handshake.');
    return { csrfToken, ucsCookie, errors };
  }

  try {
    const csrfTokenUrl = new URL('/api/v1/csrf-token', ucsUrl).toString();
    const {
      body,
      headers: ucsHeaders,
      errors: apiErrors,
    } = await getDataFromAPIImpl(csrfTokenUrl, authHeaders);
    errors.push(...apiErrors);

    if (apiErrors.length === 0 && body) {
      const responseBody = JSON.parse(new TextDecoder().decode(body));
      csrfToken = responseBody.csrfToken ?? null;
      if (!csrfToken) {
        errors.push('Failed to extract CSRF token from handshake response.');
      }
      ucsCookie = ucsHeaders ? (ucsHeaders['set-cookie'] ?? null) : null;
      if (!ucsCookie) {
        errors.push('Failed to extract cookie from handshake response.');
      }
    }
  } catch (error: unknown) {
    errors.push(
      `An unexpected error occurred during CSRF handshake: ${String(error)}`
    );
  }

  return { csrfToken, ucsCookie, errors };
};
