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

export function hasSessionEvidence(): boolean {
  return (
    sessionStorage.getItem('token') !== null || sessionStorage.getItem('auth_callback') !== null
  );
}

export function buildAuthRequestOptions(sessionStorage: Storage): RequestInit {
  const requestOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
    credentials: 'include',
  };

  try {
    const tokenData = sessionStorage.getItem('token');
    const tokens = tokenData ? JSON.parse(tokenData) : null;

    if (tokens?.refresh_token) {
      requestOptions.headers = {
        ...requestOptions.headers,
        Authorization: `refresh_token=${tokens.refresh_token}; id_token=${tokens.id_token}`,
      };
    }
  } catch {
    // Ignore JSON parse errors
  }

  return requestOptions;
}

export async function refreshTokens(apiService: IApiService): Promise<{ message: string }> {
  const requestOptions = buildAuthRequestOptions(sessionStorage);

  try {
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
  } catch (error) {
    sessionStorage.removeItem('token');
    throw error;
  }
}

export async function logout(apiService: IApiService): Promise<string> {
  const requestOptions = buildAuthRequestOptions(sessionStorage);
  sessionStorage.removeItem('token');

  const response = await apiService.request<string>('/auth/logout', 'POST', requestOptions);
  return response;
}
