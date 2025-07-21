import { Cookie } from '../models/cookie.model';
import { CookiePolicy } from '../models/cookiePolicy.model';
import { IApiService } from './api/IApiService';

interface CookiesResponse {
  data: Cookie[];
}

interface CookiePolicyResponse {
  data: CookiePolicy[];
}

export async function getCookies(apiService: IApiService) {
  const data = await apiService.request<CookiesResponse>('cookies', 'GET');
  return data.data;
}

export const getCookiesPolicybyUserId = async (
  apiService: IApiService,
  userId: string,
): Promise<boolean> => {
  try {
    const cookiePolicy = await apiService.request<CookiePolicy[]>(
      `cookies/cookiePolicy/${userId}`,
      'GET',
    );

    if (!cookiePolicy || cookiePolicy.length === 0) {
      return false;
    }
    return true;
  } catch (error: unknown) {
    // eslint-disable-next-line no-console
    console.error('Error checking cookies policy:', error);
    return false;
  }
};

export async function createCookiesPolicy(apiService: IApiService, cookiesPolicy: CookiePolicy[]) {
  const data = await apiService.request<CookiePolicyResponse>('cookies/cookiePolicy', 'POST', {
    body: JSON.stringify(cookiesPolicy),
  });
  return data.data;
}
