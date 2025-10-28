import { User } from '../models/user.model';
import { IApiService } from './api/IApiService';

export async function isAuthenticated(apiService: IApiService): Promise<User> {
  const user = await apiService.request<User>('/getUser', 'GET', { credentials: 'include' });
  return user;
}

export function redirectToLogin(apiBaseUrl: string): void {
  globalThis.location.href = `${apiBaseUrl}/auth/login-url`;
}

export const refreshTokens = async (apiService: IApiService): Promise<void> => {
  await apiService.request('/auth/refresh-token', 'POST', {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}), // Send an empty JSON object as body
  });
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
