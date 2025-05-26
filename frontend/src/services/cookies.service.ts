import API_URL from '../config/config.const';
import { CookiePolicy } from '../models/cookiePolicy.model';

export async function getCookies() {
  const response = await fetch(`${API_URL}/cookies`, { credentials: 'include' });
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();

  return data.data;
}

export const getCookiesPolicybyUserId = async (userId: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/users/cookiePolicy/${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (response.status === 200) {
      return true;
    }
    if (response.status === 404) {
      return false;
    }
    throw new Error(`Unexpected response status: ${response.status}`);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error checking cookies policy:', error);
    return false;
  }
};

export async function createCookiesPolicy(cookiesPolicy: CookiePolicy[]) {
  const response = await fetch(`${API_URL}/users/cookiePolicy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(cookiesPolicy),
  });
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();

  return data.data;
}
