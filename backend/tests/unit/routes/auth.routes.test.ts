import Fastify from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { authRoutes } from '../../../src/routes/auth.routes';
import { authProvider } from '../../../src/providers/provider-resolver';

describe('authRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();
    server.register(import('@fastify/cookie')); // Register cookie plugin
    // Removed: server.register(import('@fastify/redirect')); // Register redirect plugin
    await server.register(authRoutes);
    await server.ready();

    // Mock authProvider methods
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      userInfo: {
        sub: 'user123',
        email: 'test@example.com',
        email_verified: true,
      },
      roles: ['user'],
    });
    vi.spyOn(authProvider, 'getLoginUrl').mockResolvedValue(
      'http://mock-login-url.com'
    );
    vi.spyOn(authProvider, 'exchangeCodeForTokens').mockResolvedValue({
      accessToken: 'mock_access_token',
      refreshToken: 'mock_refresh_token',
      idToken: 'mock_id_token',
      // Removed: expiresIn: 3600,
    });
    vi.spyOn(authProvider, 'refreshToken').mockResolvedValue({
      accessToken: 'new_mock_access_token',
      refreshToken: 'new_mock_refresh_token',
      idToken: 'new_mock_id_token',
      // Removed: expiresIn: 3600,
    });
    vi.spyOn(authProvider, 'logout').mockResolvedValue(undefined);

    // Mock process.env.FRONTEND_URL
    process.env.FRONTEND_URL = 'http://localhost:3000';
  });

  // GET /getUser tests
  test('GET /getUser returns 200 OK with user info on success', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/getUser',
      cookies: { access_token: 'valid_access_token' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      sub: 'user123',
      email: 'test@example.com',
      email_verified: true,
      roles: ['user'],
    });
    expect(authProvider.getUserInfo).toHaveBeenCalledWith('valid_access_token');
  });

  test('GET /getUser returns 401 if access token is missing', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/getUser',
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: 'Access token is missing or expired',
    });
  });

  test('GET /getUser returns 500 on authProvider.getUserInfo error', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockRejectedValue(
      new Error('Provider error')
    );

    const response = await server.inject({
      method: 'GET',
      url: '/getUser',
      cookies: { access_token: 'valid_access_token' },
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: 'Failed to fetch user info',
      detail: 'Provider error',
    });
  });

  // GET /auth/login-url tests
  test('GET /auth/login-url redirects to login URL on success', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/auth/login-url',
    });

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe('http://mock-login-url.com');
    expect(authProvider.getLoginUrl).toHaveBeenCalled();
  });

  test('GET /auth/login-url returns 500 on authProvider.getLoginUrl error', async () => {
    vi.spyOn(authProvider, 'getLoginUrl').mockRejectedValue(
      new Error('Login URL error')
    );

    const response = await server.inject({
      method: 'GET',
      url: '/auth/login-url',
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: 'Failed to generate login URL',
      detail: 'Login URL error',
    });
  });

  // GET /auth/callback tests
  test('GET /auth/callback redirects and sets cookies on success', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/auth/callback?code=mock_code',
    });

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe('http://localhost:3000');
    expect(response.headers['set-cookie']).toBeDefined();
    expect(response.headers['set-cookie']).toContain(
      'id_token=mock_id_token; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
    expect(response.headers['set-cookie']).toContain(
      'access_token=mock_access_token; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
    expect(response.headers['set-cookie']).toContain(
      'refresh_token=mock_refresh_token; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
    expect(authProvider.exchangeCodeForTokens).toHaveBeenCalledWith(
      'mock_code'
    );
  });

  test('GET /auth/callback returns 400 if authorization code is missing', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/auth/callback',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'Bad Request' });
  });

  test('GET /auth/callback redirects to /500 on authProvider.exchangeCodeForTokens error', async () => {
    vi.spyOn(authProvider, 'exchangeCodeForTokens').mockRejectedValue(
      new Error('Exchange error')
    );

    const response = await server.inject({
      method: 'GET',
      url: '/auth/callback?code=mock_code',
    });

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe('http://localhost:3000/500');
  });

  // POST /auth/refresh-token tests
  test('POST /auth/refresh-token returns 200 OK and sets new access token on success', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/auth/refresh-token',
      cookies: { refresh_token: 'old_refresh_token' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ message: 'Token refreshed' });
    expect(response.headers['set-cookie']).toBeDefined();
    expect(response.headers['set-cookie']).toContain(
      'access_token=new_mock_access_token; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
    expect(response.headers['set-cookie']).toContain(
      'refresh_token=new_mock_refresh_token; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
    expect(response.headers['set-cookie']).toContain(
      'id_token=new_mock_id_token; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
    expect(authProvider.refreshToken).toHaveBeenCalledWith('old_refresh_token');
  });

  test('POST /auth/refresh-token returns 401 if refresh token is missing', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/auth/refresh-token',
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'No refresh token found' });
  });

  test('POST /auth/refresh-token returns 401 on authProvider.refreshToken error', async () => {
    vi.spyOn(authProvider, 'refreshToken').mockRejectedValue(
      new Error('Refresh error')
    );

    const response = await server.inject({
      method: 'POST',
      url: '/auth/refresh-token',
      cookies: { refresh_token: 'invalid_refresh_token' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: 'Failed to refresh token',
    });
  });

  // POST /auth/logout tests
  test('POST /auth/logout returns 200 OK and clears cookies on success', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/auth/logout',
      cookies: {
        id_token: 'valid_id_token',
        access_token: 'abc',
        refresh_token: 'xyz',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ message: 'Logged out successfully' });
    expect(response.headers['set-cookie']).toBeDefined();
    expect(authProvider.logout).toHaveBeenCalledWith('valid_id_token');
  });

  test('POST /auth/logout returns 400 if ID token is missing', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/auth/logout',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'ID token is missing, cannot log out',
    });
  });

  test('POST /auth/logout returns 500 on authProvider.logout error', async () => {
    vi.spyOn(authProvider, 'logout').mockRejectedValue(
      new Error('Logout error')
    );

    const response = await server.inject({
      method: 'POST',
      url: '/auth/logout',
      cookies: { id_token: 'invalid_id_token' },
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: 'Failed to log out',
      detail: 'Logout error',
    });
  });
});
