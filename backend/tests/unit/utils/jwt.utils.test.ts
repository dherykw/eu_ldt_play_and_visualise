import { describe, expect, it } from 'vitest';
import { getLocaleFromAccessToken } from '../../../src/utils/jwt.utils';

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
});
