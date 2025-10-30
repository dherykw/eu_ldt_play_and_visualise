// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BaseAuthProvider } from '../../../src/providers/auth-base.provider';
import { IdentityManagementAuthProvider } from '../../../src/providers/identity-management.provider';

describe('IdentityManagementAuthProvider', () => {
  let provider: IdentityManagementAuthProvider;

  beforeEach(() => {
    provider = new IdentityManagementAuthProvider();
    (provider as any).baseUrl = 'https://auth.example.com';
    (provider as any).clientId = 'test-client-id';
    (provider as any).clientSecret = 'test-client-secret';
    (provider as any).redirectUri = 'https://app.example.com/callback';
    (provider as any).realm = 'test-realm';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generatePkcePair', () => {
    it('should generate a valid PKCE pair', () => {
      const { codeVerifier, codeChallenge } = (
        provider as any
      ).generatePkcePair();
      expect(codeVerifier).toMatch(/^[A-Za-z0-9\-_]{43,128}$/);
      expect(codeChallenge).toMatch(/^[A-Za-z0-9\-_]{43,128}$/);
    });
  });

  describe('getLoginUrl', () => {
    it('should return a correct login URL and set codeVerifier', async () => {
      const url = await provider.getLoginUrl();
      expect(url).toContain('client_id=test-client-id');
      expect(url).toContain(
        'redirect_uri=https%3A%2F%2Fapp.example.com%2Fcallback'
      );
      expect(url).toContain('response_type=code');
      expect(url).toContain('code_challenge=');
      expect(url).toContain('code_challenge_method=S256');
      expect((provider as any).codeVerifier).toMatch(
        /^[A-Za-z0-9\-_]{43,128}$/
      );
    });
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

      const payload = {
        iss: 'https://auth.example.com',
        realm: 'test-realm',
      };
      const base64urlPayload = Buffer.from(JSON.stringify(payload)).toString(
        'base64url'
      );
      const token = `header.${base64urlPayload}.signature`;

      const result = await provider.getUserInfo(token);

      expect(fetch).toHaveBeenCalledWith(
        'https://auth.example.com/realms/test-realm/protocol/openid-connect/userinfo',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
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

  describe('exchangeCodeForTokens', () => {
    it('should use provided codeVerifier if available', async () => {
      const mockExchange = vi
        .spyOn(BaseAuthProvider.prototype, 'exchangeCodeForTokens')
        .mockResolvedValue({
          accessToken: 'a',
          refreshToken: 'r',
          idToken: 'i',
        });

      await provider.exchangeCodeForTokens('abc123', 'provided-verifier');
      expect(mockExchange).toHaveBeenCalledWith('abc123', 'provided-verifier');
    });

    it('should use stored codeVerifier if not provided', async () => {
      const { codeVerifier } = (provider as any).generatePkcePair();
      (provider as any).codeVerifier = codeVerifier;

      const mockExchange = vi
        .spyOn(BaseAuthProvider.prototype, 'exchangeCodeForTokens')
        .mockResolvedValue({
          accessToken: 'a',
          refreshToken: 'r',
          idToken: 'i',
        });

      await provider.exchangeCodeForTokens('abc123');

      expect(mockExchange).toHaveBeenCalledWith('abc123', codeVerifier);
    });

    it('should generate new verifier if none is available', async () => {
      (provider as any).codeVerifier = null;

      const mockExchange = vi
        .spyOn(BaseAuthProvider.prototype, 'exchangeCodeForTokens')
        .mockResolvedValue({
          accessToken: 'a',
          refreshToken: 'r',
          idToken: 'i',
        });

      await provider.exchangeCodeForTokens('abc123');

      expect(mockExchange).toHaveBeenCalledWith(
        'abc123',
        expect.stringMatching(/^[A-Za-z0-9\-_]{43,128}$/)
      );
    });
  });
});
