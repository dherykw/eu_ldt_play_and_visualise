// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataItem } from '../../../src/pages/Plots/utils/shared';
import {
  getDateProperties,
  getNonDateNonEmptyProperties,
  getNumericProperties,
} from '../../../src/utils/filterNumericProperties';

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

describe('getDateProperties', () => {
  it('should return empty array when data is null', () => {
    const result = getDateProperties(['prop1'], null);
    expect(result).toEqual([]);
  });

  it('should return empty array when data is empty', () => {
    const result = getDateProperties(['prop1'], []);
    expect(result).toEqual([]);
  });

  it('should detect ISO date string columns as dates', () => {
    const data: DataItem[] = [
      { date: '2024-01-15', value: 10 },
      { date: '2024-02-20', value: 20 },
    ];
    const result = getDateProperties(['date', 'value'], data);
    expect(result).toEqual(['date']);
  });

  it('should detect epoch millisecond columns as dates', () => {
    const data: DataItem[] = [
      { time: 1774600409552, value: 10 },
      { time: 1774600286490, value: 20 },
      { time: 1774600235300, value: 30 },
    ];
    const result = getDateProperties(['time', 'value'], data);
    expect(result).toEqual(['time']);
  });

  it('should detect epoch millisecond string columns as dates', () => {
    const data: DataItem[] = [
      { time: '1774600409552', value: 10 },
      { time: '1774600286490', value: 20 },
    ];
    const result = getDateProperties(['time', 'value'], data);
    expect(result).toEqual(['time']);
  });

  it('should not detect small numbers as dates', () => {
    const data: DataItem[] = [
      { id: 1, value: 10 },
      { id: 2, value: 20 },
    ];
    const result = getDateProperties(['id', 'value'], data);
    expect(result).toEqual([]);
  });

  it('should not detect year-like numbers as dates', () => {
    const data: DataItem[] = [
      { year: 2024, value: 10 },
      { year: 2025, value: 20 },
    ];
    const result = getDateProperties(['year', 'value'], data);
    expect(result).toEqual([]);
  });

  it('should not detect 10-digit epoch seconds as dates', () => {
    const data: DataItem[] = [
      { time: 1774600409, value: 10 },
      { time: 1774600286, value: 20 },
    ];
    const result = getDateProperties(['time', 'value'], data);
    expect(result).toEqual([]);
  });

  it('should detect column as date when majority of values are epoch ms', () => {
    const data: DataItem[] = [
      { time: 1774600409552, value: 10 },
      { time: 1774600286490, value: 20 },
      { time: null, value: 30 },
    ] as unknown as DataItem[];
    const result = getDateProperties(['time'], data);
    expect(result).toEqual(['time']);
  });

  it('should not detect column as date when minority of values are epoch ms', () => {
    const data: DataItem[] = [
      { time: 1774600409552, value: 10 },
      { time: 'not-a-date', value: 20 },
      { time: 'also-not', value: 30 },
    ];
    const result = getDateProperties(['time'], data);
    expect(result).toEqual([]);
  });
});

describe('getNonDateNonEmptyProperties', () => {
  it('should exclude epoch millisecond columns', () => {
    const data: DataItem[] = [
      { time: 1774600409552, value: 10, name: 'A' },
      { time: 1774600286490, value: 20, name: 'B' },
    ];
    const result = getNonDateNonEmptyProperties(['time', 'value', 'name'], data);
    expect(result).not.toContain('time');
    expect(result).toContain('value');
    expect(result).toContain('name');
  });
});
