// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { extractPrimitiveValues } from '../../../src/utils/processJson';

describe('processJson', () => {
  describe('extractPrimitiveValues', () => {
    it('should extract primitive values from a flat object', () => {
      const obj = { name: 'Alice', age: 30, isActive: true };
      const result = extractPrimitiveValues(obj);
      expect(result.sort()).toEqual(['30', 'Alice', 'true'].sort());
    });

    it('should extract primitive values from a nested object', () => {
      const obj = {
        user: { name: 'Bob', id: 123 },
        settings: { theme: 'dark' },
      };
      const result = extractPrimitiveValues(obj);
      expect(result.sort()).toEqual(['123', 'Bob', 'dark'].sort());
    });

    it('should extract primitive values from an array of primitives', () => {
      const arr = ['apple', 1, true];
      const result = extractPrimitiveValues(arr);
      expect(result.sort()).toEqual(['1', 'apple', 'true'].sort());
    });

    it('should extract primitive values from an array of objects', () => {
      const arr = [
        { item: 'A', price: 10 },
        { item: 'B', price: 20 },
      ];
      const result = extractPrimitiveValues(arr);
      expect(result.sort()).toEqual(['10', '20', 'A', 'B'].sort());
    });

    it('should handle mixed nested structures (objects and arrays)', () => {
      const obj = {
        data: [{ value: 100 }, { text: 'hello' }],
        meta: { version: '1.0' },
      };
      const result = extractPrimitiveValues(obj);
      expect(result.sort()).toEqual(['1.0', '100', 'hello'].sort());
    });

    it('should convert Date objects to ISO strings', () => {
      const date = new Date('2023-01-01T12:00:00.000Z');
      const obj = { timestamp: date };
      const result = extractPrimitiveValues(obj);
      expect(result).toEqual([date.toISOString()]);
    });

    it('should handle null and undefined values', () => {
      const obj = { a: null, b: undefined, c: 'value' };
      const result = extractPrimitiveValues(obj);
      expect(result).toEqual(['value']);
    });

    it('should return an empty array for an empty object or array', () => {
      expect(extractPrimitiveValues({})).toEqual([]);
      expect(extractPrimitiveValues([])).toEqual([]);
    });

    it('should return an empty array for null or undefined input', () => {
      expect(extractPrimitiveValues(null)).toEqual([]);
      expect(extractPrimitiveValues(undefined)).toEqual([]);
    });
  });
});
