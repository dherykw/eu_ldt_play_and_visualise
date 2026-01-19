// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import formatString, {
  formatCamelCaseToTitleCaseSingular,
  formatStringtoCamelCaseSingular,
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
