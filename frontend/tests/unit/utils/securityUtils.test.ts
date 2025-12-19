// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { isSafeId, sanitizeId } from '../../../src/utils/securityUtils';

describe('securityUtils', () => {
  describe('isSafeId', () => {
    it('should accept valid UUID', () => {
      expect(isSafeId('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    });

    it('should accept valid numeric ID', () => {
      expect(isSafeId('12345')).toBe(true);
    });

    it('should accept alphanumeric with hyphens and underscores', () => {
      expect(isSafeId('report_123-abc')).toBe(true);
    });

    it('should reject URLs with http://', () => {
      expect(isSafeId('http://malicious.com')).toBe(false);
    });

    it('should reject URLs with https://', () => {
      expect(isSafeId('https://malicious.com')).toBe(false);
    });

    it('should reject URLs with ftp://', () => {
      expect(isSafeId('ftp://malicious.com')).toBe(false);
    });

    it('should reject URLs with custom protocol', () => {
      expect(isSafeId('javascript://alert(1)')).toBe(false);
    });

    it('should reject path traversal with ../', () => {
      expect(isSafeId('../../../etc/passwd')).toBe(false);
    });

    it('should reject path traversal with ./', () => {
      expect(isSafeId('./malicious')).toBe(false);
    });

    it('should reject backslash paths', () => {
      expect(isSafeId(String.raw`..\...\windows`)).toBe(false);
    });

    it('should reject special characters', () => {
      expect(isSafeId('id?param=value')).toBe(false);
      expect(isSafeId('id#fragment')).toBe(false);
      expect(isSafeId('id/path')).toBe(false);
      expect(isSafeId('id@host')).toBe(false);
    });

    it('should reject null', () => {
      expect(isSafeId(null)).toBe(false);
    });

    it('should reject undefined', () => {
      expect(isSafeId(undefined)).toBe(false);
    });

    it('should reject empty string', () => {
      expect(isSafeId('')).toBe(false);
    });

    it('should reject non-string values', () => {
      expect(isSafeId(123 as unknown as string)).toBe(false);
      expect(isSafeId({} as unknown as string)).toBe(false);
      expect(isSafeId([] as unknown as string)).toBe(false);
    });
  });

  describe('sanitizeId', () => {
    it('should return the ID if it is safe', () => {
      expect(sanitizeId('550e8400-e29b-41d4-a716-446655440000')).toBe(
        '550e8400-e29b-41d4-a716-446655440000',
      );
      expect(sanitizeId('12345')).toBe('12345');
      expect(sanitizeId('report_123-abc')).toBe('report_123-abc');
    });

    it('should return empty string if ID is a URL', () => {
      expect(sanitizeId('http://malicious.com')).toBe('');
      expect(sanitizeId('https://malicious.com')).toBe('');
      expect(sanitizeId('javascript://alert(1)')).toBe('');
    });

    it('should return empty string if ID contains path traversal', () => {
      expect(sanitizeId('../../../etc/passwd')).toBe('');
      expect(sanitizeId('./malicious')).toBe('');
      expect(sanitizeId(String.raw`..\...\windows`)).toBe('');
    });

    it('should return empty string if ID contains special characters', () => {
      expect(sanitizeId('id?param=value')).toBe('');
      expect(sanitizeId('id#fragment')).toBe('');
      expect(sanitizeId('id/path')).toBe('');
    });

    it('should return empty string for null or undefined', () => {
      expect(sanitizeId(null)).toBe('');
      expect(sanitizeId(undefined)).toBe('');
      expect(sanitizeId('')).toBe('');
    });
  });
});
