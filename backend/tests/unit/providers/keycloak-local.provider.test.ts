// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Paez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KeycloakAuthProvider } from '../../../src/providers/keycloak-local.provider';

describe('KeycloakAuthProvider', () => {
  let provider: KeycloakAuthProvider;
  const FAKE_CLIENT_SECRET = `my-secret-${Date.now()}`;

  beforeEach(() => {
    vi.stubEnv('OAUTH2_BASE_URL', 'https://auth.example.com');
    vi.stubEnv('OAUTH2_CLIENT_ID', 'my-client-id');
    vi.stubEnv('OAUTH2_CLIENT_SECRET', FAKE_CLIENT_SECRET);
    vi.stubEnv('OAUTH2_CALLBACK_URL', 'https://myapp.com/callback');
    vi.stubEnv('OAUTH2_REALM', 'myrealm');

    provider = new KeycloakAuthProvider();
  });

  it('should generate a correct login URL with required params', async () => {
    const url = await provider.getLoginUrl();

    expect(url).toContain(
      'https://auth.example.com/realms/myrealm/protocol/openid-connect/auth'
    );
    expect(url).toContain('client_id=my-client-id');
    expect(url).toContain('redirect_uri=https%3A%2F%2Fmyapp.com%2Fcallback');
    expect(url).toContain('response_type=code');
    expect(url).toContain('scope=openid');
    expect(url).toContain('state=12345');
    expect(url).toContain('nonce=67890');
  });

  it('should properly encode query parameters', async () => {
    (provider as any).redirectUri = 'https://myapp.com/callback?x=1&y=2';
    const url = await provider.getLoginUrl();

    expect(url).toContain(
      'redirect_uri=https%3A%2F%2Fmyapp.com%2Fcallback%3Fx%3D1%26y%3D2'
    );
  });

  describe('getUserInfo', () => {
    it('returns user info correctly', async () => {
      const fakeUserInfo = { name: 'John Doe', active: true };
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            json: () => Promise.resolve(fakeUserInfo),
          })
        )
      );

      const payload = {
        iss: 'https://auth.example.com',
        realm: 'myrealm',
      };
      const base64urlPayload = Buffer.from(JSON.stringify(payload)).toString(
        'base64url'
      );
      const token = `header.${base64urlPayload}.signature`;

      const result = await provider.getUserInfo(token);

      expect(fetch).toHaveBeenCalledWith(
        'https://auth.example.com/realms/myrealm/protocol/openid-connect/token/introspect',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `token=${token}&client_id=my-client-id&client_secret=${FAKE_CLIENT_SECRET}`,
        }
      );
      expect(result).toEqual({
        userInfo: fakeUserInfo,
        roles: [],
      });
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

      await expect(provider.getUserInfo('badtoken')).rejects.toThrow(
        'Failed to fetch user info'
      );
    });
  });
});
