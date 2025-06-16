import { User } from '../models/user.model';
import { IApiService } from './api/IApiService'; // New import

export async function isAuthenticated(apiService: IApiService): Promise<User> {
  // Use apiService.request for GET requests
  const user = await apiService.request<User>('/getUser', 'GET', { credentials: 'include' });
  // Assuming apiService.request handles !response.ok and throws appropriate errors
  return user;
}

export function redirectToLogin(apiBaseUrl: string): void {
  window.location.href = `${apiBaseUrl}/auth/login-url`;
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
  // Use apiService.request for POST requests
  return apiService.request<string>('/auth/logout', 'POST', {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}), // Send an empty JSON object as body
  });
}
