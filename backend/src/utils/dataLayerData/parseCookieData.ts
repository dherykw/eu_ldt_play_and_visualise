// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
export function parseCookieData(
  cookieString: string
): Record<string, string> | null {
  try {
    const cookieData: Record<string, string> = {};
    cookieString.split('; ').forEach((cookie) => {
      const [key, value] = cookie.split('=');
      if (key && value) {
        cookieData[key.trim()] = value.trim();
      }
    });

    if (Object.keys(cookieData).length > 0) {
      return cookieData;
    }
    return null;
  } catch {
    return null;
  }
}
