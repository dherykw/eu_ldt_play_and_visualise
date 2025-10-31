import { IGetDataFromAPI } from '../../services/dataLayerData.service.js';
import { parseCookieData } from './parseCookieData.js';

export type ICsrfHandshake = (
  ucsUrl: string,
  getDataFromAPIImpl: IGetDataFromAPI,
  cookieHeader: string
) => Promise<{
  csrfToken: string | null;
  ucsCookie: string | null;
  errors: string[];
}>;

export const getCsrfHandshake: ICsrfHandshake = async (
  ucsUrl: string,
  getDataFromAPIImpl: IGetDataFromAPI,
  cookieHeader: string
) => {
  const errors: string[] = [];
  let csrfToken: string | null = null;
  let ucsCookie: string | null = null;

  try {
    const parsedCookies = parseCookieData(cookieHeader);
    const accessToken = parsedCookies?.access_token;

    if (!accessToken) {
      errors.push('Missing access_token in cookieHeader for CSRF handshake.');
      return { csrfToken, ucsCookie, errors };
    }

    const authHeaders: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
    };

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
