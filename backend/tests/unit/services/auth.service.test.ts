import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  getTokenFromCodeFlow,
  getUserFromToken,
  logoutFromProvider,
} from '../../../src/services/auth.service';
import { TEST_ACCESS_TOKEN } from '../../constants';

global.fetch = vi.fn();

describe('getUserFromToken', () => {
  const mockServer = {
    oauth2: {
      userinfo: vi.fn(),
    },
  };

  test('should return null if no token is provided', async () => {
    const result = await getUserFromToken(mockServer as any, null);
    expect(result).toBeNull();
  });

  test('should return user if token is valid', async () => {
    const mockUser = { id: '123', name: 'Test User' };
    mockServer.oauth2.userinfo.mockResolvedValue(mockUser);

    const result = await getUserFromToken(mockServer as any, 'valid-token');
    expect(result).toEqual(mockUser);
    expect(mockServer.oauth2.userinfo).toHaveBeenCalledWith('valid-token');
  });

  test('should return null if userinfo throws an error', async () => {
    mockServer.oauth2.userinfo.mockRejectedValue(new Error('Invalid token'));

    const result = await getUserFromToken(mockServer as any, 'invalid-token');
    expect(result).toBeNull();
  });
});

describe('getUserFromToken', () => {
  const mockServer = {
    oauth2: {
      userinfo: vi.fn(),
    },
  };

  test('should return null if no token is provided', async () => {
    const result = await getUserFromToken(mockServer as any, null);
    expect(result).toBeNull();
  });

  test('should return user if token is valid', async () => {
    const mockUser = { id: '123', name: 'Test User' };
    mockServer.oauth2.userinfo.mockResolvedValue(mockUser);

    const result = await getUserFromToken(mockServer as any, 'valid-token');
    expect(result).toEqual(mockUser);
    expect(mockServer.oauth2.userinfo).toHaveBeenCalledWith('valid-token');
  });

  test('should return null if userinfo throws an error', async () => {
    mockServer.oauth2.userinfo.mockRejectedValue(new Error('Invalid token'));

    const result = await getUserFromToken(mockServer as any, 'invalid-token');
    expect(result).toBeNull();
  });
});

describe('getTokenFromCodeFlow', () => {
  const mockServer = {
    oauth2: {
      getAccessTokenFromAuthorizationCodeFlow: vi.fn(),
    },
  };

  test('should return token from code flow', async () => {
    const mockToken = { access_token: TEST_ACCESS_TOKEN };
    mockServer.oauth2.getAccessTokenFromAuthorizationCodeFlow.mockResolvedValue(
      mockToken
    );

    const result = await getTokenFromCodeFlow({} as any, mockServer as any);

    expect(result).toEqual(mockToken);
    expect(
      mockServer.oauth2.getAccessTokenFromAuthorizationCodeFlow
    ).toHaveBeenCalledWith(expect.any(Object));
  });

  test('should throw an error if code flow fails', async () => {
    mockServer.oauth2.getAccessTokenFromAuthorizationCodeFlow.mockRejectedValue(
      new Error('Code flow failed')
    );

    await expect(
      getTokenFromCodeFlow({} as any, mockServer as any)
    ).rejects.toThrow('Code flow failed');
  });
});

describe('logoutFromProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OAUTH2_OAUTH_ISSUER = 'http://example.com';
    process.env.OAUTH2_CLIENT_ID = 'test-client-id';
    process.env.OAUTH2_CLIENT_SECRET = 'test-client-secret';
  });

  test('should return true if logout is successful', async () => {
    (global.fetch as vi.Mock).mockResolvedValue({ ok: true });

    const result = await logoutFromProvider('test-id-token');
    expect(result).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      'http://example.com/protocol/openid-connect/logout',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: expect.any(URLSearchParams),
      })
    );
  });

  test('should return false if logout fails', async () => {
    (global.fetch as vi.Mock).mockResolvedValue({ ok: false });

    const result = await logoutFromProvider('test-id-token');
    expect(result).toBe(false);
  });

  test('should return false if fetch throws an error', async () => {
    (global.fetch as vi.Mock).mockRejectedValue(new Error('Network error'));

    const result = await logoutFromProvider('test-id-token');
    expect(result).toBe(false);
  });
});
