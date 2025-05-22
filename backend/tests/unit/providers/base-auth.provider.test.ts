import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BaseAuthProvider } from '../../../src/providers/auth-base.provider';
import { ACCESS_TOKEN_BASE_AUTH } from '../../constants';

class TestAuthProvider extends BaseAuthProvider {
  async getLoginUrl(): Promise<string> {
    return 'http://login.url';
  }
}

describe('BaseAuthProvider', () => {
  beforeEach(() => {
    process.env.OAUTH2_BASE_URL = 'http://fake-oauth.com';
    process.env.OAUTH2_CLIENT_ID = 'fake-client-id';
    process.env.OAUTH2_CLIENT_SECRET = 'fake-client-secret';
    process.env.OAUTH2_CALLBACK_URL = 'http://callback.url';
    process.env.OAUTH2_REALM = 'fake-realm';

    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('constructor initializes correctly', () => {
    const instance = new TestAuthProvider();
    expect(instance.baseUrl).toBe('http://fake-oauth.com');
    expect(instance.clientId).toBe('fake-client-id');
  });

  describe('getUserInfo', () => {
    it('returns user info correctly', async () => {
      const fakeUserInfo = { name: 'John Doe' };
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            json: () => Promise.resolve(fakeUserInfo),
          })
        )
      );

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo('token123');

      expect(fetch).toHaveBeenCalledWith(
        'http://fake-oauth.com/realms/fake-realm/protocol/openid-connect/userinfo',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            Authorization: 'Bearer token123',
          }),
        })
      );
      expect(result).toEqual(fakeUserInfo);
    });

    it('throws error when fetch is not ok', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: false,
            text: () => Promise.resolve('Unauthorized'),
          })
        )
      );

      const instance = new TestAuthProvider();
      await expect(instance.getUserInfo('badtoken')).rejects.toThrow(
        'Failed to fetch user info: Unauthorized'
      );
    });
  });

  describe('exchangeCodeForTokens', () => {
    it('exchanges code for tokens with codeVerifier', async () => {
      const fakeTokens = {
        access_token: 'access',
        refresh_token: 'refresh',
        id_token: 'id',
      };
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            json: () => Promise.resolve(fakeTokens),
          })
        )
      );

      const instance = new TestAuthProvider();
      const tokens = await instance.exchangeCodeForTokens(
        'code123',
        'verifier123'
      );

      expect(fetch).toHaveBeenCalledWith(
        'http://fake-oauth.com/realms/fake-realm/protocol/openid-connect/token',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: expect.any(URLSearchParams),
        })
      );

      expect(tokens).toEqual({
        accessToken: 'access',
        refreshToken: 'refresh',
        idToken: 'id',
      });

      const callBody = (fetch as unknown as jest.Mock).mock.calls[0][1].body;
      expect(callBody.toString()).toContain('code_verifier=verifier123');
    });

    it('exchanges code without codeVerifier', async () => {
      const fakeTokens = {
        access_token: 'access2',
        refresh_token: 'refresh2',
        id_token: 'id2',
      };
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            json: () => Promise.resolve(fakeTokens),
          })
        )
      );

      const instance = new TestAuthProvider();
      const tokens = await instance.exchangeCodeForTokens('code456');

      expect(tokens.accessToken).toBe('access2');
      const callBody = (fetch as unknown as jest.Mock).mock.calls[0][1].body;
      expect(callBody.toString()).not.toContain('code_verifier');
    });

    it('throws error if fetch is not ok', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: false,
            text: () => Promise.resolve('Bad request'),
          })
        )
      );

      const instance = new TestAuthProvider();
      await expect(instance.exchangeCodeForTokens('badcode')).rejects.toThrow(
        'Failed to exchange code for tokens: Bad request'
      );
    });
  });

  describe('refreshToken', () => {
    it('refreshes token successfully', async () => {
      const fakeTokens = {
        access_token: ACCESS_TOKEN_BASE_AUTH,
        refresh_token: 'newRefresh',
        id_token: 'newId',
      };
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            json: () => Promise.resolve(fakeTokens),
          })
        )
      );

      const instance = new TestAuthProvider();
      const tokens = await instance.refreshToken('oldRefresh');

      expect(fetch).toHaveBeenCalledWith(
        'http://fake-oauth.com/realms/fake-realm/protocol/openid-connect/token',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: expect.any(URLSearchParams),
        })
      );

      expect(tokens).toEqual({
        accessToken: ACCESS_TOKEN_BASE_AUTH,
        refreshToken: 'newRefresh',
        idToken: 'newId',
      });
    });

    it('throws error if refresh token fail', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: false,
            text: () => Promise.resolve('Refresh failed'),
          })
        )
      );

      const instance = new TestAuthProvider();
      await expect(instance.refreshToken('badRefresh')).rejects.toThrow(
        'Failed to refresh token: Refresh failed'
      );
    });
  });

  describe('logout', () => {
    it('logout succesfully', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve({ ok: true }))
      );

      const instance = new TestAuthProvider();
      await expect(instance.logout('idToken123')).resolves.toBeUndefined();

      expect(fetch).toHaveBeenCalledWith(
        'http://fake-oauth.com/realms/fake-realm/protocol/openid-connect/logout',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: expect.any(URLSearchParams),
        })
      );
    });

    it('throws error if logout fails', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve({ ok: false }))
      );

      const instance = new TestAuthProvider();
      await expect(instance.logout('badIdToken')).rejects.toThrow(
        'Failed to logout'
      );
    });
  });
});
