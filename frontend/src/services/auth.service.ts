import { API_URL } from '../config/config.const';

export async function logout(): Promise<string> {
  return fetch(`${API_URL}/auth/logout`, { credentials: 'include' }).then((res) => res.text());
}
