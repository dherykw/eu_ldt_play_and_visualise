// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { truncateJson } from '../../../src/utils/truncateJson';

describe('truncateJson', () => {
  describe('when value is within maxLength', () => {
    it('returns the stringified value unchanged for a short object', () => {
      const input = { a: 1 };
      const result = truncateJson(input);
      expect(result).toBe(JSON.stringify(input, null, 2));
    });

    it('returns the string value unchanged when it is short enough', () => {
      const input = '{"a":1}';
      const result = truncateJson(input);
      expect(result).toBe(input);
    });

    it('returns an empty string unchanged', () => {
      expect(truncateJson('')).toBe('');
    });

    it('returns null stringified unchanged', () => {
      expect(truncateJson(null)).toBe('null');
    });

    it('returns a short array unchanged', () => {
      const input = [1, 2, 3];
      const result = truncateJson(input);
      expect(result).toBe(JSON.stringify(input, null, 2));
    });

    it('respects a custom maxLength', () => {
      const input = '12345';
      expect(truncateJson(input, 10)).toBe('12345');
    });

    it('returns string exactly at maxLength unchanged', () => {
      const input = 'a'.repeat(150);
      expect(truncateJson(input)).toBe(input);
    });
  });

  describe('when value exceeds maxLength', () => {
    it('truncates a long string with ellipsis', () => {
      const input = 'a'.repeat(200);
      const result = truncateJson(input);
      expect(result).toContain('...');
      expect(result.startsWith('a'.repeat(150))).toBe(true);
    });

    it('closes with } for a long object string', () => {
      const input = '{"key":"' + 'x'.repeat(200) + '"}';
      const result = truncateJson(input);
      expect(result).toContain('...');
      expect(result.endsWith('\n}')).toBe(true);
    });

    it('closes with ] for a long array string', () => {
      const input = '[' + 'x'.repeat(200) + ']';
      const result = truncateJson(input);
      expect(result).toContain('...');
      expect(result.endsWith('\n]')).toBe(true);
    });

    it('truncates a large object and closes with }', () => {
      const largeObject = { data: 'x'.repeat(200) };
      const result = truncateJson(largeObject);
      expect(result).toContain('...');
      expect(result.endsWith('\n}')).toBe(true);
    });

    it('truncates a large array and closes with ]', () => {
      const largeArray = Array(50).fill('some-value');
      const result = truncateJson(largeArray);
      expect(result).toContain('...');
      expect(result.endsWith('\n]')).toBe(true);
    });

    it('respects a custom maxLength when truncating', () => {
      const input = 'a'.repeat(50);
      const result = truncateJson(input, 20);
      expect(result.startsWith('a'.repeat(20))).toBe(true);
      expect(result).toContain('...');
    });
  });

  describe('edge cases', () => {
    it('handles numbers', () => {
      expect(truncateJson(42)).toBe('42');
    });

    it('handles booleans', () => {
      expect(truncateJson(true)).toBe('true');
      expect(truncateJson(false)).toBe('false');
    });

    it('handles nested objects', () => {
      const input = { a: { b: { c: 1 } } };
      const result = truncateJson(input);
      expect(result).toBe(JSON.stringify(input, null, 2));
    });
  });
});
