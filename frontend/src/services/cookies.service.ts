import { Cookie } from '../models/cookie.model';
import { CookiePolicy } from '../models/cookiePolicy.model';
import { IApiService, CustomError } from './api/IApiService';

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
    await apiService.request<CookiePolicy[]>(`users/cookiePolicy/${userId}`, 'GET');
    return true;
  } catch (error: unknown) {
    if (error instanceof CustomError && error.code === '404') {
      return false;
    }
    // eslint-disable-next-line no-console
    console.error('Error checking cookies policy:', error);
    return false;
  }
};

export async function createCookiesPolicy(apiService: IApiService, cookiesPolicy: CookiePolicy[]) {
  const data = await apiService.request<CookiePolicyResponse>('users/cookiePolicy', 'POST', {
    body: JSON.stringify(cookiesPolicy),
  });
  return data.data;
}
