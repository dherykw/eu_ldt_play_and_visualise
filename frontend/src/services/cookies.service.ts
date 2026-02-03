// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Cookie } from '../models/cookie.model';
import { CookiePolicy } from '../models/cookiePolicy.model';
import { IApiService } from './api/IApiService';

type CookiesResponse = Cookie[];

interface CookiePolicyResponse {
  data: CookiePolicy[];
}

export async function getCookies(apiService: IApiService) {
  const data = await apiService.request<CookiesResponse>('cookies', 'GET');
  return data;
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
  } catch {
    return false;
  }
};

export const getUserAcceptedCookies = async (
  apiService: IApiService,
  userId: string,
): Promise<string[]> => {
  try {
    const cookiePolicy = await apiService.request<CookiePolicy[]>(
      `cookies/cookiePolicy/${userId}`,
      'GET',
    );

    if (!cookiePolicy || cookiePolicy.length === 0) {
      return [];
    }
    return cookiePolicy.map((policy) => policy.cookie_id);
  } catch {
    return [];
  }
};

export async function createCookiesPolicy(apiService: IApiService, cookiesPolicy: CookiePolicy[]) {
  const data = await apiService.request<CookiePolicyResponse>('cookies/cookiePolicy', 'POST', {
    body: JSON.stringify(cookiesPolicy),
  });
  return data.data;
}

export async function updateCookiesPolicy(apiService: IApiService, cookiesPolicy: CookiePolicy[]) {
  const data = await apiService.request<CookiePolicyResponse>('cookies/cookiePolicy', 'PUT', {
    body: JSON.stringify(cookiesPolicy),
  });
  return data.data;
}
