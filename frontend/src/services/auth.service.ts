import API_URL from '../config/config.const';
import UnauthorizedError from '../exceptions/UnauthorizedException';
import { User } from '../models/user.model';

export async function isAuthenticated(): Promise<User> {
  const response = await fetch(`${API_URL}/getUser`, { credentials: 'include' });

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  return response.json();
}

export async function getLoginUrl(): Promise<string> {
  const response = await fetch(`${API_URL}/auth/login-url`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status}: Could not obtain authentication URL`);
  }

  const data = await response.json();

  if (typeof data.loginUrl !== 'string' || !data.loginUrl) {
    throw new Error('Invalid response: loginUrl not found');
  }

  return data.loginUrl;
}

export const refreshTokens = async (): Promise<void> => {
  const response = await fetch(`${API_URL}/auth/refresh-token`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  return response.json();
};

export async function logout(): Promise<string> {
  return fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  }).then((res) => res.text());
}
