// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import { User } from '../models/user.model';
import { IApiService } from './api/IApiService';

export async function isAuthenticated(apiService: IApiService): Promise<User> {
  const user = await apiService.request<User>('/getUser', 'GET', { credentials: 'include' });
  return user;
}

export function redirectToLogin(apiBaseUrl: string): void {
  globalThis.location.href = `${apiBaseUrl}/auth/login-url`;
}

export function buildAuthRequestOptions(sessionStorage: Storage): RequestInit {
  const tokenData = sessionStorage.getItem('token');
  const tokens = tokenData ? JSON.parse(tokenData) : null;

  const requestOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  };

  if (tokens?.refresh_token) {
    try {
      const payload = JSON.parse(atob(tokens.refresh_token.split('.')[1]));
      const isExpired = !payload.exp || Date.now() > payload.exp * 1000;
      if (isExpired) {
        requestOptions.credentials = 'include';
      } else {
        requestOptions.headers = {
          ...requestOptions.headers,
          Cookie: `refresh_token=${tokens.refresh_token}; id_token=${tokens.id_token}`,
        };
      }
    } catch {
      requestOptions.credentials = 'include';
    }
  } else {
    requestOptions.credentials = 'include';
  }

  return requestOptions;
}

export async function refreshTokens(apiService: IApiService): Promise<{ message: string }> {
  const requestOptions = buildAuthRequestOptions(sessionStorage);

  const response = await apiService.request<{
    message: string;
    refresh_token?: string;
    id_token?: string;
  }>('/auth/refresh-token', 'POST', requestOptions);

  if (response.refresh_token) {
    sessionStorage.setItem(
      'token',
      JSON.stringify({
        refresh_token: response.refresh_token,
        id_token: response.id_token,
      }),
    );
  }

  return { message: response.message };
}

export async function logout(apiService: IApiService): Promise<string> {
  const requestOptions = buildAuthRequestOptions(sessionStorage);
  sessionStorage.removeItem('token');

  const response = await apiService.request<string>('/auth/logout', 'POST', requestOptions);
  return response;
}
