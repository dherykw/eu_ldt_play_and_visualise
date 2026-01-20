// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import {
  getLocaleFromAccessToken,
  getTokenDates,
  getRefreshInterval,
  getAzpFromToken,
} from '../../../src/utils/jwt.utils';

const createMockJwt = (payload: object): string => {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' })
  ).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    'base64url'
  );
  const signature = 'mock_signature';
  return `${header}.${encodedPayload}.${signature}`;
};

describe('jwt.utils', () => {
  describe('getLocaleFromAccessToken', () => {
    it('should return "en-GB" if no locale claim is present', () => {
      const accessToken = createMockJwt({ userId: '123' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" for "en-US" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'en-US' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" for "en" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'en' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "es-ES" for "es-ES" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'es-ES' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('es-ES');
    });

    it('should return "es-ES" for "es-MX" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'es-MX' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('es-ES');
    });

    it('should return "fr-FR" for "fr-FR" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'fr-FR' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('fr-FR');
    });

    it('should return "fr-FR" for "fr-CA" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'fr-CA' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('fr-FR');
    });

    it('should return "de-DE" for "de-DE" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'de-DE' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('de-DE');
    });

    it('should return "de-DE" for "de-AT" locale claim', () => {
      const accessToken = createMockJwt({ locale: 'de-AT' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('de-DE');
    });

    it('should return "en-GB" for unsupported language codes', () => {
      const accessToken = createMockJwt({ locale: 'zh-CN' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" for an invalid JWT format (less than 3 parts)', () => {
      const accessToken = `invalid.jwt-${Date.now()}`;
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" for an invalid JWT format (more than 3 parts)', () => {
      const accessToken = `invalid.jwt.format.${Date.now()}`;
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" for a malformed payload (not valid base64)', () => {
      const header = Buffer.from(
        JSON.stringify({ alg: 'HS256', typ: 'JWT' })
      ).toString('base64url');
      const malformedPayload = '!!!!'; // Not valid base64
      const signature = 'mock_signature';
      const accessToken = `${header}.${malformedPayload}.${signature}`;
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" for a payload that is not valid JSON', () => {
      const header = Buffer.from(
        JSON.stringify({ alg: 'HS256', typ: 'JWT' })
      ).toString('base64url');
      const invalidJsonPayload =
        Buffer.from('not a json').toString('base64url');
      const signature = 'mock_signature';
      const accessToken = `${header}.${invalidJsonPayload}.${signature}`;
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" if locale is an empty string', () => {
      const accessToken = createMockJwt({ locale: '' });
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" if locale is null', () => {
      const accessToken = createMockJwt({ locale: null });
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });

    it('should return "en-GB" if locale is undefined', () => {
      const accessToken = createMockJwt({ locale: undefined });
      expect(getLocaleFromAccessToken(accessToken)).toBe('en-GB');
    });
  });

  describe('getTokenDates', () => {
    it('should return createdAt and expiresAt for a valid access token', () => {
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat + 3600;
      const payload = Buffer.from(JSON.stringify({ iat, exp })).toString(
        'base64'
      );
      const accessToken = `header.${payload}.signature`;

      expect(getTokenDates(accessToken)).toEqual({
        createdAt: iat,
        expiresAt: exp,
      });
    });

    it('should return null for an invalid token format', () => {
      const accessToken = `invalid-token-${Date.now()}`;
      expect(getTokenDates(accessToken)).toBeNull();
    });

    it('should return null for a token with a non-base64 payload', () => {
      const accessToken = `header.not-base64-payload-${Date.now()}.signature`;
      expect(getTokenDates(accessToken)).toBeNull();
    });

    it('should return null for a token with a non-JSON payload', () => {
      const payload = Buffer.from('just a string').toString('base64');
      const accessToken = `header.${payload}.signature`;
      expect(getTokenDates(accessToken)).toBeNull();
    });

    it('should return null for an empty string', () => {
      const accessToken = '';
      expect(getTokenDates(accessToken)).toBeNull();
    });

    it('should return nul if createdAt and expiresAt are not in the payload', () => {
      const payload = Buffer.from(JSON.stringify({ other: 'data' })).toString(
        'base64'
      );
      const accessToken = `header.${payload}.signature`;

      expect(getTokenDates(accessToken)).toBeNull();
    });
  });

  describe('getRefreshInterval', () => {
    it('should return default 5 minutes if tokenDates is null', () => {
      const accessToken = `invalid-token-${Date.now()}`;

      expect(getRefreshInterval(accessToken)).toBe(1000 * 60 * 5);
    });

    it('should calculate 80% of total validity for a valid token', () => {
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat + 3600;
      const payload = Buffer.from(JSON.stringify({ iat, exp })).toString(
        'base64'
      );
      const accessToken = `header.${payload}.signature`;

      const expectedRefreshInterval = 3600 * 0.8 * 1000;
      expect(getRefreshInterval(accessToken)).toBe(expectedRefreshInterval);
    });

    it('should return minimum 1 minute if calculated interval is less than 1 minute', () => {
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat + 30;
      const payload = Buffer.from(JSON.stringify({ iat, exp })).toString(
        'base64'
      );
      const accessToken = `header.${payload}.signature`;

      expect(getRefreshInterval(accessToken)).toBe(1000 * 60);
    });

    it('should return minimum 1 minute if createdAt and expiresAt are the same', () => {
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat;
      const payload = Buffer.from(JSON.stringify({ iat, exp })).toString(
        'base64'
      );
      const accessToken = `header.${payload}.signature`;

      expect(getRefreshInterval(accessToken)).toBe(1000 * 60);
    });

    it('should return 80% of validity if it is exactly 1 minute', () => {
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat + 60;
      const payload = Buffer.from(JSON.stringify({ iat, exp })).toString(
        'base64'
      );
      const accessToken = `header.${payload}.signature`;

      expect(getRefreshInterval(accessToken)).toBe(1000 * 60);
    });
  });

  describe('getAzpFromToken', () => {
    it('should return azp value from token payload', () => {
      const accessToken = createMockJwt({ azp: 'my-client-app' });
      expect(getAzpFromToken(accessToken)).toBe('my-client-app');
    });

    it('should return null when azp is not present in token', () => {
      const accessToken = createMockJwt({
        sub: 'user123',
        email: 'test@example.com',
      });
      expect(getAzpFromToken(accessToken)).toBeNull();
    });

    it('should return null when azp is explicitly null', () => {
      const accessToken = createMockJwt({ azp: null });
      expect(getAzpFromToken(accessToken)).toBeNull();
    });

    it('should return null for an invalid JWT format (less than 3 parts)', () => {
      const accessToken = `invalid.jwt-${Date.now()}`;
      expect(getAzpFromToken(accessToken)).toBeNull();
    });

    it('should return null for an invalid JWT format (more than 3 parts)', () => {
      const accessToken = `invalid.jwt.format.${Date.now()}`;
      expect(getAzpFromToken(accessToken)).toBeNull();
    });

    it('should return null for a malformed payload (not valid base64)', () => {
      const header = Buffer.from(
        JSON.stringify({ alg: 'HS256', typ: 'JWT' })
      ).toString('base64url');
      const malformedPayload = '!!!!'; // Not valid base64
      const signature = 'mock_signature';
      const accessToken = `${header}.${malformedPayload}.${signature}`;
      expect(getAzpFromToken(accessToken)).toBeNull();
    });

    it('should return null for a payload that is not valid JSON', () => {
      const header = Buffer.from(
        JSON.stringify({ alg: 'HS256', typ: 'JWT' })
      ).toString('base64url');
      const invalidJsonPayload =
        Buffer.from('not a json').toString('base64url');
      const signature = 'mock_signature';
      const accessToken = `${header}.${invalidJsonPayload}.${signature}`;
      expect(getAzpFromToken(accessToken)).toBeNull();
    });

    it('should return null for an empty string', () => {
      const accessToken = '';
      expect(getAzpFromToken(accessToken)).toBeNull();
    });

    it('should handle azp as empty string', () => {
      const accessToken = createMockJwt({ azp: '' });
      expect(getAzpFromToken(accessToken)).toBe('');
    });

    it('should handle azp with special characters', () => {
      const accessToken = createMockJwt({ azp: 'client-app_123.test' });
      expect(getAzpFromToken(accessToken)).toBe('client-app_123.test');
    });
  });
});
