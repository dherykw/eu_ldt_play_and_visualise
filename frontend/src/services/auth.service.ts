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

export const refreshTokens = async (apiService: IApiService): Promise<{ message: string }> => {
  const response = await apiService.request<{ message: string }>('/auth/refresh-token', 'POST', {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}), // Send an empty JSON object as body
  });
  return response;
};

export async function logout(apiService: IApiService): Promise<string> {
  return apiService.request<string>('/auth/logout', 'POST', {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}), // Send an empty JSON object as body
  });
}
