import { FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { refreshToken } from '../../../src/controllers/auth.controller.ts';

const log = {
  error: vi.fn(),
  child: vi.fn().mockReturnThis(),
} as any;

const mockReply = () => {
  return {
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
    setCookie: vi.fn(),
  } as unknown as FastifyReply;
};

describe('refreshToken controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should return 401 if no refresh_token cookie is present', async () => {
    const request = { cookies: {}, log } as unknown as FastifyRequest;
    const reply = mockReply();

    await refreshToken(request, reply);

    expect(reply.status).toHaveBeenCalledWith(401);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'No refresh token found',
    });
  });

  test('should return 500 if client ID or secret is missing', async () => {
    const request = {
      cookies: { refresh_token: 'mock' },
      log,
    } as unknown as FastifyRequest;

    const reply = mockReply();

    const env = { ...process.env };
    delete process.env.OAUTH2_CLIENT_ID;
    delete process.env.OAUTH2_CLIENT_SECRET;

    await refreshToken(request, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'OAuth2 client ID or secret is missing',
    });

    process.env = env;
  });

  test('should return 401 if fetch fails (invalid token)', async () => {
    const request = {
      cookies: { refresh_token: 'invalid' },
      log,
    } as unknown as FastifyRequest;
    const reply = mockReply();

    process.env.OAUTH2_CLIENT_ID = 'client-id';
    process.env.OAUTH2_CLIENT_SECRET = 'secret';
    process.env.OAUTH2_TOKEN_URL = 'https://example.com/token';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: vi.fn().mockResolvedValue({ error: 'invalid_grant' }),
      })
    );

    await refreshToken(request, reply);

    expect(reply.status).toHaveBeenCalledWith(401);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Failed to refresh token',
    });
  });

  test('should refresh token and set cookies', async () => {
    const request = {
      cookies: { refresh_token: 'valid-token' },
      log,
    } as unknown as FastifyRequest;
    const reply = mockReply();

    const tokenResponse = {
      // snyk-code-ignore-next-line hardcoded
      access_token: 'new-access-token',
      // snyk-code-ignore-next-line hardcoded
      refresh_token: 'new-refresh-token',
    };

    const mockFetchResponse = {
      ok: true,
      json: vi.fn().mockResolvedValue(tokenResponse),
    };

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockFetchResponse));

    await refreshToken(request, reply);

    expect(fetch).toHaveBeenCalled();
    expect(reply.setCookie).toHaveBeenCalledWith(
      'access_token',
      'new-access-token',
      expect.objectContaining({ httpOnly: true, secure: true, sameSite: 'lax' })
    );
    expect(reply.setCookie).toHaveBeenCalledWith(
      'refresh_token',
      'new-refresh-token',
      expect.any(Object)
    );
    expect(reply.status).toHaveBeenCalledWith(200);
    expect(reply.send).toHaveBeenCalledWith({ message: 'Token refreshed' });
  });
});
