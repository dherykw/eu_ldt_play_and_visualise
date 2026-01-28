// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 *   Luis Aviles
 */
import { describe, expect, it } from 'vitest';
import { extractUserIdFromToken } from './tokenDecoder.js';

describe('extractUserIdFromToken', () => {
  // Helper function to create a valid JWT token
  const createToken = (payload: Record<string, unknown>): string => {
    const header = Buffer.from(
      JSON.stringify({ alg: 'HS256', typ: 'JWT' })
    ).toString('base64url');
    const payloadEncoded = Buffer.from(JSON.stringify(payload)).toString(
      'base64url'
    );
    const signature = 'mock_signature';
    return `${header}.${payloadEncoded}.${signature}`;
  };

  describe('Authorization header extraction', () => {
    it('should extract user ID from Bearer token in Authorization header', () => {
      const token = createToken({ sub: 'user123' });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('user123');
    });

    it('should extract user ID from user_id claim', () => {
      const token = createToken({ user_id: 'user456' });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('user456');
    });

    it('should extract user ID from preferred_username claim', () => {
      const token = createToken({ preferred_username: 'john.doe' });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('john.doe');
    });

    it('should prioritize sub over user_id', () => {
      const token = createToken({ sub: 'user_sub', user_id: 'user_id' });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('user_sub');
    });

    it('should prioritize user_id over preferred_username', () => {
      const token = createToken({
        user_id: 'user_id',
        preferred_username: 'username',
      });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('user_id');
    });

    it('should return undefined if Authorization header has no Bearer prefix', () => {
      const token = createToken({ sub: 'user123' });
      const authHeader = `Basic ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBeUndefined();
    });

    it('should return undefined if Authorization header is malformed', () => {
      const authHeader = 'MalformedHeader';

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBeUndefined();
    });

    it('should be case-insensitive for Bearer prefix', () => {
      const token = createToken({ sub: 'user123' });
      const authHeader = `bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('user123');
    });
  });

  describe('Cookie extraction', () => {
    it('should extract user ID from access_token cookie', () => {
      const token = createToken({ sub: 'user789' });
      const cookieHeader = `access_token=${token}`;

      const result = extractUserIdFromToken(undefined, cookieHeader);

      expect(result).toBe('user789');
    });

    it('should extract token from cookie with semicolon separator', () => {
      const token = createToken({ sub: 'user_cookie' });
      const cookieHeader = `sessionId=abc123; access_token=${token}; path=/`;

      const result = extractUserIdFromToken(undefined, cookieHeader);

      expect(result).toBe('user_cookie');
    });

    it('should extract token from cookie with comma separator', () => {
      const token = createToken({ sub: 'user_comma' });
      const cookieHeader = `access_token=${token}, other=value`;

      const result = extractUserIdFromToken(undefined, cookieHeader);

      expect(result).toBe('user_comma');
    });

    it('should return undefined if access_token cookie is not present', () => {
      const cookieHeader = `sessionId=abc123; other=value`;

      const result = extractUserIdFromToken(undefined, cookieHeader);

      expect(result).toBeUndefined();
    });

    it('should return undefined if access_token cookie is empty', () => {
      const cookieHeader = `access_token=`;

      const result = extractUserIdFromToken(undefined, cookieHeader);

      expect(result).toBeUndefined();
    });
  });

  describe('Authorization header priority over cookies', () => {
    it('should prefer Authorization header over cookie header', () => {
      const headerToken = createToken({ sub: 'from_header' });
      const cookieToken = createToken({ sub: 'from_cookie' });
      const authHeader = `Bearer ${headerToken}`;
      const cookieHeader = `access_token=${cookieToken}`;

      const result = extractUserIdFromToken(authHeader, cookieHeader);

      expect(result).toBe('from_header');
    });

    it('should fall back to cookie if Authorization header is invalid', () => {
      const cookieToken = createToken({ sub: 'from_cookie' });
      const authHeader = 'Invalid';
      const cookieHeader = `access_token=${cookieToken}`;

      const result = extractUserIdFromToken(authHeader, cookieHeader);

      expect(result).toBe('from_cookie');
    });
  });

  describe('JWT structure validation', () => {
    it('should return undefined if token is not a valid JWT (no dots)', () => {
      const authHeader = 'Bearer invalidtoken';

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBeUndefined();
    });

    it('should return undefined if token has incorrect number of parts', () => {
      const authHeader = 'Bearer header.payload';

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBeUndefined();
    });

    it('should return undefined if token has more than 3 parts', () => {
      const authHeader = 'Bearer header.payload.signature.extra';

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBeUndefined();
    });

    it('should return undefined if payload is invalid JSON', () => {
      const header = Buffer.from(JSON.stringify({ alg: 'HS256' })).toString(
        'base64url'
      );
      const payload = Buffer.from('not json').toString('base64url');
      const token = `${header}.${payload}.signature`;
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBeUndefined();
    });
  });

  describe('Edge cases', () => {
    it('should handle undefined authHeader and cookieHeader', () => {
      const result = extractUserIdFromToken();

      expect(result).toBeUndefined();
    });

    it('should ignore array-type headers', () => {
      const token = createToken({ sub: 'user123' });
      const authHeaderArray = [`Bearer ${token}`];

      const result = extractUserIdFromToken(authHeaderArray as any);

      expect(result).toBeUndefined();
    });

    it('should handle tokens with base64url characters (- and _)', () => {
      // Create a payload that will contain - and _ in base64 encoding
      const token = createToken({ sub: 'user_with-special_chars_123' });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('user_with-special_chars_123');
    });

    it('should return undefined if all user ID claims are missing', () => {
      const token = createToken({ other_claim: 'value' });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBeUndefined();
    });

    it('should return empty string in user ID claim if sub is empty', () => {
      const token = createToken({ sub: '' });
      const authHeader = `Bearer ${token}`;

      const result = extractUserIdFromToken(authHeader);

      expect(result).toBe('');
    });
  });
});
