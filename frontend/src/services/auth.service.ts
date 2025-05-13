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

// export async function getLoginUrl(): Promise<string> {
//   return fetch(`${API_URL}/auth/login-url`, { credentials: 'include' }).then((res) => res.text());
// }

export async function getLoginUrl(): Promise<string> {
  try {
    const response = await fetch(`${API_URL}/auth/login-url`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Error ${response.status}: No se pudo obtener la URL de autenticación`);
    }

    const data = await response.json();
    const { loginUrl } = data;

    if (!loginUrl || typeof loginUrl !== 'string') {
      throw new Error('Respuesta inválida: loginUrl no encontrado');
    }

    return loginUrl; // Devolver solo la cadena de la URL
  } catch (error) {
    console.error('Error en getLoginUrl:', error);
    throw new Error('No se pudo obtener la URL de autenticación');
  }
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
