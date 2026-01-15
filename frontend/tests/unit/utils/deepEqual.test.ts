// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { deepEqual } from '../../../src/utils/deepEqual';

describe('deepEqual', () => {
  describe('Primitive values', () => {
    it('should return true for identical numbers', () => {
      expect(deepEqual(42, 42)).toBe(true);
    });

    it('should return false for different numbers', () => {
      expect(deepEqual(42, 43)).toBe(false);
    });

    it('should return true for identical strings', () => {
      expect(deepEqual('hello', 'hello')).toBe(true);
    });

    it('should return false for different strings', () => {
      expect(deepEqual('hello', 'world')).toBe(false);
    });

    it('should return true for identical booleans', () => {
      expect(deepEqual(true, true)).toBe(true);
      expect(deepEqual(false, false)).toBe(true);
    });

    it('should return false for different booleans', () => {
      expect(deepEqual(true, false)).toBe(false);
    });

    it('should return true for identical symbols', () => {
      const symbol = Symbol('test');
      expect(deepEqual(symbol, symbol)).toBe(true);
    });

    it('should return false for different symbols', () => {
      expect(deepEqual(Symbol('test1'), Symbol('test1'))).toBe(false);
    });
  });

  describe('Null and undefined', () => {
    it('should return true for both null', () => {
      expect(deepEqual(null, null)).toBe(true);
    });

    it('should return true for both undefined', () => {
      expect(deepEqual(undefined, undefined)).toBe(true);
    });

    it('should return false for null and undefined', () => {
      expect(deepEqual(null, undefined)).toBe(false);
    });

    it('should return false when comparing null with other values', () => {
      expect(deepEqual(null, 0)).toBe(false);
      expect(deepEqual(null, '')).toBe(false);
      expect(deepEqual(null, false)).toBe(false);
    });

    it('should return false when comparing undefined with other values', () => {
      expect(deepEqual(undefined, 0)).toBe(false);
      expect(deepEqual(undefined, '')).toBe(false);
      expect(deepEqual(undefined, false)).toBe(false);
    });
  });

  describe('Different types', () => {
    it('should return false when comparing number and string', () => {
      expect(deepEqual(42, '42')).toBe(false);
    });

    it('should return false when comparing boolean and number', () => {
      expect(deepEqual(true, 1)).toBe(false);
    });

    it('should return false when comparing string and object', () => {
      expect(deepEqual('test', { test: true })).toBe(false);
    });

    it('should return false when comparing number and array', () => {
      expect(deepEqual(42, [42])).toBe(false);
    });
  });

  describe('Date objects', () => {
    it('should return true for identical Date objects', () => {
      const date1 = new Date('2025-01-15T10:30:45Z');
      const date2 = new Date('2025-01-15T10:30:45Z');
      expect(deepEqual(date1, date2)).toBe(true);
    });

    it('should return false for different Date objects', () => {
      const date1 = new Date('2025-01-15T10:30:45Z');
      const date2 = new Date('2025-01-16T10:30:45Z');
      expect(deepEqual(date1, date2)).toBe(false);
    });

    it('should return true for the same Date reference', () => {
      const date = new Date('2025-01-15T10:30:45Z');
      expect(deepEqual(date, date)).toBe(true);
    });

    it('should return false when comparing Date with number', () => {
      const date = new Date('2025-01-15T10:30:45Z');
      expect(deepEqual(date, date.getTime())).toBe(false);
    });

    it('should return false when comparing Date with string', () => {
      const date = new Date('2025-01-15T10:30:45Z');
      expect(deepEqual(date, '2025-01-15T10:30:45Z')).toBe(false);
    });
  });

  describe('Arrays', () => {
    it('should return true for identical empty arrays', () => {
      expect(deepEqual([], [])).toBe(true);
    });

    it('should return true for arrays with identical primitive values', () => {
      expect(deepEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    });

    it('should return false for arrays with different lengths', () => {
      expect(deepEqual([1, 2, 3], [1, 2])).toBe(false);
    });

    it('should return false for arrays with different values', () => {
      expect(deepEqual([1, 2, 3], [1, 2, 4])).toBe(false);
    });

    it('should return true for arrays with identical objects', () => {
      expect(deepEqual([{ a: 1 }, { b: 2 }], [{ a: 1 }, { b: 2 }])).toBe(true);
    });

    it('should return true for nested arrays with identical values', () => {
      expect(
        deepEqual(
          [
            [1, 2],
            [3, 4],
          ],
          [
            [1, 2],
            [3, 4],
          ],
        ),
      ).toBe(true);
    });

    it('should return false for nested arrays with different values', () => {
      expect(
        deepEqual(
          [
            [1, 2],
            [3, 4],
          ],
          [
            [1, 2],
            [3, 5],
          ],
        ),
      ).toBe(false);
    });

    it('should handle arrays with mixed types', () => {
      expect(deepEqual([1, 'two', { three: 3 }], [1, 'two', { three: 3 }])).toBe(true);
    });

    it('should return false for arrays with different mixed types', () => {
      expect(deepEqual([1, 'two', { three: 3 }], [1, 'two', { three: 4 }])).toBe(false);
    });

    it('should handle arrays with null and undefined', () => {
      expect(deepEqual([null, undefined], [null, undefined])).toBe(true);
      expect(deepEqual([null, undefined], [undefined, null])).toBe(false);
    });

    it('should handle arrays with Date objects', () => {
      const date = new Date('2025-01-15T10:30:45Z');
      expect(deepEqual([date], [new Date('2025-01-15T10:30:45Z')])).toBe(true);
    });
  });

  describe('Objects', () => {
    it('should return true for identical empty objects', () => {
      expect(deepEqual({}, {})).toBe(true);
    });

    it('should return true for objects with identical primitive properties', () => {
      expect(deepEqual({ a: 1, b: 'test' }, { a: 1, b: 'test' })).toBe(true);
    });

    it('should return false for objects with different properties', () => {
      expect(deepEqual({ a: 1, b: 'test' }, { a: 1, b: 'different' })).toBe(false);
    });

    it('should return false for objects with different number of properties', () => {
      expect(deepEqual({ a: 1, b: 2 }, { a: 1 })).toBe(false);
    });

    it('should return false for objects with different keys', () => {
      expect(deepEqual({ a: 1 }, { b: 1 })).toBe(false);
    });

    it('should return true for nested objects with identical values', () => {
      expect(
        deepEqual(
          { user: { name: 'John', age: 30 }, active: true },
          { user: { name: 'John', age: 30 }, active: true },
        ),
      ).toBe(true);
    });

    it('should return false for nested objects with different values', () => {
      expect(
        deepEqual(
          { user: { name: 'John', age: 30 }, active: true },
          { user: { name: 'Jane', age: 30 }, active: true },
        ),
      ).toBe(false);
    });

    it('should handle objects with arrays as properties', () => {
      expect(deepEqual({ items: [1, 2, 3] }, { items: [1, 2, 3] })).toBe(true);
    });

    it('should return false for objects with arrays having different values', () => {
      expect(deepEqual({ items: [1, 2, 3] }, { items: [1, 2, 4] })).toBe(false);
    });

    it('should handle objects with Date properties', () => {
      const date = new Date('2025-01-15T10:30:45Z');
      expect(deepEqual({ date }, { date: new Date('2025-01-15T10:30:45Z') })).toBe(true);
    });

    it('should handle objects with null and undefined properties', () => {
      expect(deepEqual({ a: null, b: undefined }, { a: null, b: undefined })).toBe(true);
    });

    it('should return false when object has additional property', () => {
      expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    });

    it('should handle deeply nested objects', () => {
      const obj1 = {
        level1: {
          level2: {
            level3: {
              value: 'deep',
            },
          },
        },
      };
      const obj2 = {
        level1: {
          level2: {
            level3: {
              value: 'deep',
            },
          },
        },
      };
      expect(deepEqual(obj1, obj2)).toBe(true);
    });
  });

  describe('Complex scenarios', () => {
    it('should handle circular reference detection (same reference)', () => {
      const obj = { a: 1 };
      expect(deepEqual(obj, obj)).toBe(true);
    });

    it('should handle arrays and objects combined', () => {
      const complex1 = {
        items: [
          { id: 1, name: 'Item 1', tags: ['a', 'b'] },
          { id: 2, name: 'Item 2', tags: ['c', 'd'] },
        ],
        metadata: {
          created: new Date('2025-01-15T10:30:45Z'),
          active: true,
        },
      };
      const complex2 = {
        items: [
          { id: 1, name: 'Item 1', tags: ['a', 'b'] },
          { id: 2, name: 'Item 2', tags: ['c', 'd'] },
        ],
        metadata: {
          created: new Date('2025-01-15T10:30:45Z'),
          active: true,
        },
      };
      expect(deepEqual(complex1, complex2)).toBe(true);
    });

    it('should return false for complex objects with single difference', () => {
      const complex1 = {
        items: [
          { id: 1, name: 'Item 1' },
          { id: 2, name: 'Item 2' },
        ],
        metadata: { created: new Date('2025-01-15T10:30:45Z'), active: true },
      };
      const complex2 = {
        items: [
          { id: 1, name: 'Item 1' },
          { id: 2, name: 'Item 2' },
        ],
        metadata: { created: new Date('2025-01-15T10:30:45Z'), active: false },
      };
      expect(deepEqual(complex1, complex2)).toBe(false);
    });

    it('should handle objects with multiple nested levels and arrays', () => {
      const obj1 = {
        data: [
          { id: 1, nested: { values: [10, 20, 30] } },
          { id: 2, nested: { values: [40, 50, 60] } },
        ],
      };
      const obj2 = {
        data: [
          { id: 1, nested: { values: [10, 20, 30] } },
          { id: 2, nested: { values: [40, 50, 60] } },
        ],
      };
      expect(deepEqual(obj1, obj2)).toBe(true);
    });
  });

  describe('Edge cases', () => {
    it('should handle NaN comparison', () => {
      expect(deepEqual(NaN, NaN)).toBe(false);
    });

    it('should handle Infinity', () => {
      expect(deepEqual(Infinity, Infinity)).toBe(true);
      expect(deepEqual(-Infinity, -Infinity)).toBe(true);
      expect(deepEqual(Infinity, -Infinity)).toBe(false);
    });

    it('should handle empty string vs falsy values', () => {
      expect(deepEqual('', '')).toBe(true);
      expect(deepEqual('', 0)).toBe(false);
      expect(deepEqual('', false)).toBe(false);
    });

    it('should handle zero vs falsy values', () => {
      expect(deepEqual(0, 0)).toBe(true);
      expect(deepEqual(0, false)).toBe(false);
      expect(deepEqual(0, '')).toBe(false);
    });

    it('should handle arrays with duplicate values', () => {
      expect(deepEqual([1, 1, 1], [1, 1, 1])).toBe(true);
      expect(deepEqual([1, 1, 1], [1, 1, 2])).toBe(false);
    });

    it('should handle objects with numeric string keys', () => {
      expect(deepEqual({ '1': 'a', '2': 'b' }, { '1': 'a', '2': 'b' })).toBe(true);
      expect(deepEqual({ '1': 'a', '2': 'b' }, { 1: 'a', 2: 'b' })).toBe(true);
    });
  });
});
