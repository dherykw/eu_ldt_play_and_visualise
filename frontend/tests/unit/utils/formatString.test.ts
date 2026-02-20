// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import formatString, {
  formatCamelCaseToTitleCaseSingular,
  formatStringtoCamelCaseSingular,
  truncateJson,
} from '../../../src/utils/formatString';

describe('formatString', () => {
  describe('formatString (default export)', () => {
    it('should convert snake_case to Title Case', () => {
      expect(formatString('data_sources')).toBe('Data Sources');
      expect(formatString('data_layers')).toBe('Data Layers');
      expect(formatString('user_profile')).toBe('User Profile');
    });

    it('should handle single words', () => {
      expect(formatString('map')).toBe('Map');
      expect(formatString('report')).toBe('Report');
    });

    it('should handle already formatted strings', () => {
      expect(formatString('DataSources')).toBe('Datasources');
    });

    it('should return empty string for null or undefined', () => {
      expect(formatString(null as unknown as string)).toBe('');
      expect(formatString(undefined as unknown as string)).toBe('');
    });

    it('should return empty string for empty string', () => {
      expect(formatString('')).toBe('');
    });

    it('should return empty string for non-string input', () => {
      expect(formatString(123 as unknown as string)).toBe('');
      expect(formatString({} as unknown as string)).toBe('');
    });

    it('should handle strings with multiple underscores', () => {
      expect(formatString('data_source_configuration')).toBe('Data Source Configuration');
    });

    it('should handle uppercase letters after underscore', () => {
      expect(formatString('data_SOURCES')).toBe('Data Sources');
    });
  });

  describe('formatStringtoCamelCaseSingular', () => {
    it('should convert PascalCase to camelCase and singularize', () => {
      expect(formatStringtoCamelCaseSingular('DataSources')).toBe('dataSource');
      expect(formatStringtoCamelCaseSingular('DataLayers')).toBe('dataLayer');
      expect(formatStringtoCamelCaseSingular('Reports')).toBe('report');
    });

    it('should handle single word without plural', () => {
      expect(formatStringtoCamelCaseSingular('Map')).toBe('map');
    });

    it('should handle already camelCase', () => {
      expect(formatStringtoCamelCaseSingular('dataSource')).toBe('dataSource');
    });

    it('should only remove trailing s', () => {
      expect(formatStringtoCamelCaseSingular('Classes')).toBe('classe');
    });

    it('should handle single letter', () => {
      expect(formatStringtoCamelCaseSingular('S')).toBe('');
    });
  });

  describe('formatCamelCaseToTitleCaseSingular', () => {
    it('should convert camelCase to Title Case and singularize', () => {
      expect(formatCamelCaseToTitleCaseSingular('dataSources')).toBe('Data Source');
      expect(formatCamelCaseToTitleCaseSingular('dataLayers')).toBe('Data Layer');
      expect(formatCamelCaseToTitleCaseSingular('plots')).toBe('Plot');
    });

    it('should handle PascalCase (starting with uppercase)', () => {
      expect(formatCamelCaseToTitleCaseSingular('DataSources')).toBe('Data Source');
      expect(formatCamelCaseToTitleCaseSingular('Reports')).toBe('Report');
    });

    it('should return empty string for null or undefined', () => {
      expect(formatCamelCaseToTitleCaseSingular(null as unknown as string)).toBe('');
      expect(formatCamelCaseToTitleCaseSingular(undefined as unknown as string)).toBe('');
    });

    it('should return empty string for empty string', () => {
      expect(formatCamelCaseToTitleCaseSingular('')).toBe('');
    });

    it('should return empty string for non-string input', () => {
      expect(formatCamelCaseToTitleCaseSingular(123 as unknown as string)).toBe('');
      expect(formatCamelCaseToTitleCaseSingular({} as unknown as string)).toBe('');
    });

    it('should handle single word', () => {
      expect(formatCamelCaseToTitleCaseSingular('maps')).toBe('Map');
      expect(formatCamelCaseToTitleCaseSingular('map')).toBe('Map');
    });

    it('should handle multiple uppercase letters in sequence', () => {
      expect(formatCamelCaseToTitleCaseSingular('URLParameters')).toBe('U R L Parameter');
    });

    it('should handle trailing s removal before title case conversion', () => {
      expect(formatCamelCaseToTitleCaseSingular('dataLayers')).toBe('Data Layer');
      expect(formatCamelCaseToTitleCaseSingular('userProfiles')).toBe('User Profile');
    });
  });
});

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
