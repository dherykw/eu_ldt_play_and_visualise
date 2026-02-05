// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataItem } from '../../../src/pages/Plots/utils/shared';
import { getNumericProperties } from '../../../src/utils/filterNumericProperties';

describe('getNumericProperties', () => {
  describe('when data is empty or null', () => {
    it('should return all properties when data is null', () => {
      const properties = ['prop1', 'prop2', 'prop3'];
      const result = getNumericProperties(properties, null);
      expect(result).toEqual(properties);
    });

    it('should return all properties when data is undefined', () => {
      const properties = ['prop1', 'prop2', 'prop3'];
      const result = getNumericProperties(properties);
      expect(result).toEqual(properties);
    });

    it('should return all properties when data is empty array', () => {
      const properties = ['prop1', 'prop2', 'prop3'];
      const result = getNumericProperties(properties, []);
      expect(result).toEqual(properties);
    });
  });

  describe('numeric value validation (line 20 coverage)', () => {
    it('should include property with valid numeric string value', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: '123' }];
      const result = getNumericProperties(properties, data);
      expect(result).toContain('value');
    });

    it('should include property with valid numeric value as number', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: 42 }];
      const result = getNumericProperties(properties, data);
      expect(result).toContain('value');
    });

    it('should exclude property when value is empty string', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: '' }];
      const result = getNumericProperties(properties, data);
      expect(result).not.toContain('value');
    });

    it('should exclude property when value is not numeric (NaN)', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: 'abc' }];
      const result = getNumericProperties(properties, data);
      expect(result).not.toContain('value');
    });

    it('should exclude property when value is null', () => {
      const properties = ['value'];
      const data = [{ value: null }] as unknown as DataItem[];
      const result = getNumericProperties(properties, data);
      expect(result).not.toContain('value');
    });

    it('should exclude property when value is undefined', () => {
      const properties = ['value'];
      const data = [{ value: undefined }] as unknown as DataItem[];
      const result = getNumericProperties(properties, data);
      expect(result).not.toContain('value');
    });

    it('should include property if at least one item has valid numeric value', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: 'abc' }, { value: '456' }];
      const result = getNumericProperties(properties, data);
      expect(result).toContain('value');
    });

    it('should handle decimal numeric values', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: '3.14' }];
      const result = getNumericProperties(properties, data);
      expect(result).toContain('value');
    });

    it('should handle negative numeric values', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: '-999' }];
      const result = getNumericProperties(properties, data);
      expect(result).toContain('value');
    });

    it('should handle zero as valid numeric value', () => {
      const properties = ['value'];
      const data: DataItem[] = [{ value: '0' }];
      const result = getNumericProperties(properties, data);
      expect(result).toContain('value');
    });
  });

  describe('multiple properties filtering', () => {
    it('should filter multiple properties correctly', () => {
      const properties = ['numericProp', 'stringProp', 'anotherNumeric'];
      const data: DataItem[] = [
        {
          numericProp: '123',
          stringProp: 'not a number',
          anotherNumeric: '456',
        },
      ];
      const result = getNumericProperties(properties, data);
      expect(result).toEqual(['numericProp', 'anotherNumeric']);
    });
  });
});
