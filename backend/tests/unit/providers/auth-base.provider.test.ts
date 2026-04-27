// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { URLSearchParams } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { BaseAuthProvider } from '../../../src/providers/auth-base.provider';
import { Roles } from '../../../src/types/roles.enum';
import { ACCESS_TOKEN_BASE_AUTH } from '../../constants';

const FAKE_BASE_URL = 'https://fake-oauth.com';
const FAKE_REALM = 'fake-realm';
const FAKE_CLIENT_ID = 'fake-client-id';
const FAKE_CALLBACK_URL = 'https://callback.url';

const USERINFO_ENDPOINT = `${FAKE_BASE_URL}/realms/${FAKE_REALM}/protocol/openid-connect/userinfo`;
const TOKEN_ENDPOINT = `${FAKE_BASE_URL}/realms/${FAKE_REALM}/protocol/openid-connect/token`;
const LOGOUT_ENDPOINT = `${FAKE_BASE_URL}/realms/${FAKE_REALM}/protocol/openid-connect/logout`;
const INTROSPECT_ENDPOINT = `${FAKE_BASE_URL}/realms/${FAKE_REALM}/protocol/openid-connect/token/introspect`;

const createMockJsonResponse = (data: any) => ({
  json: () => Promise.resolve(data),
});

const createMockTextResponse = (text: string) => ({
  text: () => Promise.resolve(text),
});

const createSuccessFetch = (data: any) =>
  vi.fn(() => Promise.resolve({ ok: true, ...createMockJsonResponse(data) }));

const createFailureFetch = (message: string) =>
  vi.fn(() =>
    Promise.resolve({ ok: false, ...createMockTextResponse(message) })
  );

class TestAuthProvider extends BaseAuthProvider {
  private readonly loginUrl = 'https://login.url';

  getLoginUrl(): Promise<string> {
    return Promise.resolve(this.loginUrl);
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public getClientId(): string {
    return this.clientId;
  }
}

describe('BaseAuthProvider', () => {
  const FAKE_CLIENT_SECRET = `fake-client-secret-${Date.now()}`;
  beforeEach(() => {
    vi.stubEnv('OAUTH2_BASE_URL', FAKE_BASE_URL);
    vi.stubEnv('OAUTH2_CLIENT_ID', FAKE_CLIENT_ID);
    vi.stubEnv('OAUTH2_CLIENT_SECRET', FAKE_CLIENT_SECRET);
    vi.stubEnv('OAUTH2_CALLBACK_URL', FAKE_CALLBACK_URL);
    vi.stubEnv('OAUTH2_REALM', FAKE_REALM);

    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('constructor initializes correctly', () => {
    const instance = new TestAuthProvider();
    expect(instance.getBaseUrl()).toBe(FAKE_BASE_URL);
    expect(instance.getClientId()).toBe(FAKE_CLIENT_ID);
  });

  describe('exchangeCodeForTokens', () => {
    it('exchanges code for tokens with codeVerifier', async () => {
      const fakeTokens = {
        access_token: 'access',
        refresh_token: 'refresh',
        id_token: 'id',
      };

      vi.stubGlobal('fetch', createSuccessFetch(fakeTokens));

      const instance = new TestAuthProvider();
      const tokens = await instance.exchangeCodeForTokens(
        'code123',
        'verifier123'
      );

      expect(fetch).toHaveBeenCalledWith(
        TOKEN_ENDPOINT,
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

      const callBody = (fetch as Mock).mock.calls[0][1].body;
      expect(callBody.toString()).toContain('code_verifier=verifier123');
    });

    it('exchanges code without codeVerifier', async () => {
      const fakeTokens = {
        access_token: 'access2',
        refresh_token: 'refresh2',
        id_token: 'id2',
      };

      vi.stubGlobal('fetch', createSuccessFetch(fakeTokens));

      const instance = new TestAuthProvider();
      const tokens = await instance.exchangeCodeForTokens('code456');

      expect(tokens.accessToken).toBe('access2');
      const callBody = (fetch as Mock).mock.calls[0][1].body;
      expect(callBody.toString()).not.toContain('code_verifier');
    });

    it('throws error if fetch is not ok', async () => {
      vi.stubGlobal('fetch', createFailureFetch('Bad request'));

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

      vi.stubGlobal('fetch', createSuccessFetch(fakeTokens));

      const instance = new TestAuthProvider();
      const tokens = await instance.refreshToken('oldRefresh');

      expect(fetch).toHaveBeenCalledWith(
        TOKEN_ENDPOINT,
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
      vi.stubGlobal('fetch', createFailureFetch('Refresh failed'));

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
        LOGOUT_ENDPOINT,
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

  describe('getUserInfo', () => {
    const mockUserInfo = {
      sub: '1234567890',
      name: 'John Doe',
      email: 'john.doe@example.com',
    };

    const createMockToken = (roles?: string[]) => {
      const payload: Record<string, unknown> = {
        sub: '1234567890',
        name: 'John Doe',
        iat: 1516239022,
      };

      if (roles) {
        payload.resource_access = {
          tool1: { roles },
        };
      }

      const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
        'base64url'
      );
      return `header.${encodedPayload}.signature`;
    };

    const createExpectedUserInfo = (roles?: string[]) => {
      const baseInfo: Record<string, unknown> = {
        sub: '1234567890',
        name: 'John Doe',
        iat: 1516239022,
      };

      if (roles !== undefined) {
        baseInfo.resource_access = {
          tool1: { roles },
        };
      }

      return baseInfo;
    };

    const createBufferToString = (decoded: string) => () => decoded;

    const createBufferMock = (originalBufferFrom: typeof Buffer.from) => {
      return (data: string, encoding: BufferEncoding) => {
        if (encoding === 'base64url') {
          const decoded = originalBufferFrom(data, 'base64url').toString(
            'utf-8'
          );
          const toStringFn = createBufferToString(decoded);
          const mockBuffer = { toString: toStringFn } as Buffer;
          return mockBuffer;
        }
        return originalBufferFrom(data, encoding);
      };
    };

    beforeEach(() => {
      vi.clearAllMocks();
      const originalBufferFrom = Buffer.from.bind(Buffer);
      const bufferMock = createBufferMock(originalBufferFrom);
      const typedBufferMock = bufferMock as typeof Buffer.from;
      vi.spyOn(Buffer, 'from').mockImplementation(typedBufferMock);
    });

    it('should return user info and best role successfully', async () => {
      const roles = ['user', 'admin', Roles.TECHNICIAN, 'other'];
      const mockAccessToken = createMockToken(roles);
      vi.stubGlobal('fetch', createSuccessFetch(mockUserInfo));

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockAccessToken);

      expect(fetch).toHaveBeenCalledWith(USERINFO_ENDPOINT, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mockAccessToken}`,
        },
      });
      expect(result).toEqual({
        userInfo: createExpectedUserInfo(roles),
        roles: [Roles.ADMIN],
      });
    });

    it('should return user info with empty roles if pathRole is not found', async () => {
      const mockAccessTokenNoRoles = createMockToken();
      vi.stubGlobal('fetch', createSuccessFetch(mockUserInfo));

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockAccessTokenNoRoles);

      expect(result).toEqual({
        userInfo: createExpectedUserInfo(),
        roles: [],
      });
    });

    it('should throw an error if fetching user info fails', async () => {
      vi.stubGlobal('fetch', createFailureFetch('User info fetch failed'));

      const instance = new TestAuthProvider();
      await expect(instance.getUserInfo('invalidToken')).rejects.toThrow(
        'Failed to fetch user info'
      );
    });

    it('should return technician role when user has technician and user roles', async () => {
      const roles = ['user', 'technician'];
      const mockToken = createMockToken(roles);
      vi.stubGlobal('fetch', createSuccessFetch(mockUserInfo));

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockToken);

      expect(result).toEqual({
        userInfo: createExpectedUserInfo(roles),
        roles: [Roles.TECHNICIAN],
      });
    });

    it('should return user role when user has user role only', async () => {
      const roles = ['user'];
      const mockToken = createMockToken(roles);
      vi.stubGlobal('fetch', createSuccessFetch(mockUserInfo));

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockToken);

      expect(result).toEqual({
        userInfo: createExpectedUserInfo(roles),
        roles: [Roles.USER],
      });
    });

    it('should return empty array when no roles', async () => {
      const roles: string[] = [];
      const mockToken = createMockToken(roles);
      vi.stubGlobal('fetch', createSuccessFetch(mockUserInfo));

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockToken);

      expect(result).toEqual({
        userInfo: createExpectedUserInfo(roles),
        roles: [],
      });
    });

    it('should return empty array when user has invalid role only', async () => {
      const roles = ['invalid'];
      const mockToken = createMockToken(roles);
      vi.stubGlobal('fetch', createSuccessFetch(mockUserInfo));

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockToken);

      expect(result).toEqual({
        userInfo: createExpectedUserInfo(roles),
        roles: [],
      });
    });

    it('should use empty strings when OAUTH2_CLIENT_ID and OAUTH2_CLIENT_SECRET are undefined', async () => {
      const mockToken = createMockToken(['user']);
      vi.stubGlobal('fetch', createSuccessFetch(mockUserInfo));
      vi.stubEnv('OAUTH2_CLIENT_ID', undefined);
      vi.stubEnv('OAUTH2_CLIENT_SECRET', undefined);

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockToken);

      expect(fetch).toHaveBeenCalledWith(USERINFO_ENDPOINT, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mockToken}`,
        },
      });
      expect(result.roles).toEqual([Roles.USER]);
    });

    it('should fallback to introspect when userinfo endpoint fails', async () => {
      const roles = ['user', 'admin'];
      const mockToken = createMockToken(roles);

      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          ...createMockJsonResponse({ ...mockUserInfo, active: true }),
        });

      vi.stubGlobal('fetch', fetchMock);

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockToken);

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenNthCalledWith(1, USERINFO_ENDPOINT, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mockToken}`,
        },
      });
      expect(fetchMock).toHaveBeenNthCalledWith(2, INTROSPECT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `token=${mockToken}&client_id=${FAKE_CLIENT_ID}&client_secret=${FAKE_CLIENT_SECRET}`,
      });
      expect(result).toEqual({
        userInfo: createExpectedUserInfo(roles),
        roles: [Roles.ADMIN],
      });
    });

    it('should fallback to introspect when userinfo endpoint throws an error', async () => {
      const roles = ['user', 'technician'];
      const mockToken = createMockToken(roles);

      const fetchMock = vi
        .fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          ...createMockJsonResponse({ ...mockUserInfo, active: true }),
        });

      vi.stubGlobal('fetch', fetchMock);

      const instance = new TestAuthProvider();
      const result = await instance.getUserInfo(mockToken);

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenNthCalledWith(1, USERINFO_ENDPOINT, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mockToken}`,
        },
      });
      expect(fetchMock).toHaveBeenNthCalledWith(2, INTROSPECT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `token=${mockToken}&client_id=${FAKE_CLIENT_ID}&client_secret=${FAKE_CLIENT_SECRET}`,
      });
      expect(result).toEqual({
        userInfo: createExpectedUserInfo(roles),
        roles: [Roles.TECHNICIAN],
      });
    });

    it('should throw error when userinfo fails and introspect returns inactive token', async () => {
      const mockToken = createMockToken(['user']);

      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          ...createMockJsonResponse({ ...mockUserInfo, active: false }),
        });

      vi.stubGlobal('fetch', fetchMock);

      const instance = new TestAuthProvider();
      await expect(instance.getUserInfo(mockToken)).rejects.toThrow(
        'Failed to fetch user info'
      );

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenNthCalledWith(1, USERINFO_ENDPOINT, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mockToken}`,
        },
      });
      expect(fetchMock).toHaveBeenNthCalledWith(2, INTROSPECT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `token=${mockToken}&client_id=${FAKE_CLIENT_ID}&client_secret=${FAKE_CLIENT_SECRET}`,
      });
    });

    it('should throw error when both userinfo and introspect endpoints throw errors', async () => {
      const mockToken = createMockToken(['user']);

      const fetchMock = vi
        .fn()
        .mockRejectedValueOnce(new Error('Userinfo network error'))
        .mockRejectedValueOnce(new Error('Introspect network error'));

      vi.stubGlobal('fetch', fetchMock);

      const instance = new TestAuthProvider();
      await expect(instance.getUserInfo(mockToken)).rejects.toThrow(
        'Failed to fetch user info'
      );

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenNthCalledWith(1, USERINFO_ENDPOINT, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mockToken}`,
        },
      });
      expect(fetchMock).toHaveBeenNthCalledWith(2, INTROSPECT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `token=${mockToken}&client_id=${FAKE_CLIENT_ID}&client_secret=${FAKE_CLIENT_SECRET}`,
      });
    });
  });
});

describe('getClientCredentialsToken', () => {
  const authServer = 'https://test-auth.com/realms/TEST/protocol/openid-connect/token';
  const clientId = 'test-client';
  const clientSecret = `test-secret-${Date.now()}`;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should obtain client credentials token successfully', async () => {
    const fakeAccessToken = `fake-access-token-${Date.now()}`;
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ access_token: fakeAccessToken }),
        })
      )
    );

    const token = await BaseAuthProvider.getClientCredentialsToken(
      authServer,
      clientId,
      clientSecret
    );

    expect(fetch).toHaveBeenCalledWith(
      authServer,
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: expect.any(URLSearchParams),
      })
    );
    expect(token).toBe(fakeAccessToken);

    const callBody = (fetch as Mock).mock.calls[0][1].body;
    expect(callBody.toString()).toContain('grant_type=client_credentials');
    expect(callBody.toString()).toContain(`client_id=${clientId}`);
    expect(callBody.toString()).toContain(`client_secret=${clientSecret}`);
  });

  it('should throw error if fetch is not ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: false,
          text: () => Promise.resolve('Client credentials error'),
        })
      )
    );

    await expect(
      BaseAuthProvider.getClientCredentialsToken(
        authServer,
        clientId,
        clientSecret
      )
    ).rejects.toThrow(
      'Failed to obtain client credentials token: Client credentials error'
    );
  });

  it('should throw error if access token is not found in response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({}),
        })
      )
    );

    await expect(
      BaseAuthProvider.getClientCredentialsToken(
        authServer,
        clientId,
        clientSecret
      )
    ).rejects.toThrow('Access token not found in response');
  });
});

describe('tokenExchange', () => {
  beforeEach(() => {
    vi.stubEnv('OAUTH2_BASE_URL', 'https://fake-oauth.com');
    vi.stubEnv('OAUTH2_CLIENT_ID', 'fake-client-id');
    vi.stubEnv('OAUTH2_CLIENT_SECRET', 'fake-client-secret');
    vi.stubEnv('OAUTH2_CALLBACK_URL', 'https://callback.url');
    vi.stubEnv('OAUTH2_REALM', 'fake-realm');

    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('should exchange token successfully with token-exchange grant', async () => {
    const fakeTokens = {
      access_token: ACCESS_TOKEN_BASE_AUTH,
      refresh_token: 'new_refresh',
      id_token: 'new_id',
    };

    vi.stubGlobal('fetch', createSuccessFetch(fakeTokens));

    const instance = new TestAuthProvider();
    const tokens = await instance.tokenExchange('old_refresh_token');

    expect(fetch).toHaveBeenCalledWith(
      'https://fake-oauth.com/realms/fake-realm/protocol/openid-connect/token',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: expect.any(URLSearchParams),
      })
    );

    expect(tokens).toEqual({
      accessToken: ACCESS_TOKEN_BASE_AUTH,
      refreshToken: 'new_refresh',
      idToken: 'new_id',
    });

    const callBody = (fetch as Mock).mock.calls[0][1].body;
    expect(callBody.toString()).toContain(
      'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Atoken-exchange'
    );
    expect(callBody.toString()).toContain('subject_token=old_refresh_token');
    expect(callBody.toString()).toContain(
      'subject_token_type=urn%3Aietf%3Aparams%3Aoauth%3Atoken-type%3Aaccess_token'
    );
    expect(callBody.toString()).toContain(
      'requested_token_type=urn%3Aietf%3Aparams%3Aoauth%3Atoken-type%3Aaccess_token'
    );
    expect(callBody.toString()).toContain(
      `client_id=${process.env.OAUTH2_CLIENT_ID}`
    );
  });

  it('should throw error if token exchange fetch fails', async () => {
    vi.stubGlobal('fetch', createFailureFetch('Token exchange failed'));

    const instance = new TestAuthProvider();
    await expect(instance.tokenExchange('invalid_token')).rejects.toThrow(
      'Failed to exchange token: Token exchange failed'
    );
  });

  it('should include audience in token exchange request', async () => {
    const fakeTokens = {
      access_token: ACCESS_TOKEN_BASE_AUTH,
      refresh_token: 'new_refresh',
      id_token: 'new_id',
    };

    vi.stubGlobal('fetch', createSuccessFetch(fakeTokens));

    const instance = new TestAuthProvider();
    await instance.tokenExchange('old_refresh_token');

    const callBody = (fetch as Mock).mock.calls[0][1].body;
    expect(callBody.toString()).toContain(
      `audience=${process.env.OAUTH2_CLIENT_ID}`
    );
  });

  it('should handle token exchange with special characters in token', async () => {
    const fakeTokens = {
      access_token: `new_access_with_special_chars_${Date.now()}`,
      refresh_token: 'new_refresh_token',
      id_token: 'new_id_token',
    };

    vi.stubGlobal('fetch', createSuccessFetch(fakeTokens));

    const instance = new TestAuthProvider();
    const specialToken = 'token_with-special.chars/+=';
    const tokens = await instance.tokenExchange(specialToken);

    expect(tokens.accessToken).toBe(fakeTokens.access_token);
  });
});
