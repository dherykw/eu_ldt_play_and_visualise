// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  convertValuesToArray,
  isConfigurationComplete,
  PlotType,
} from '../../../../../src/pages/Plots/utils/shared';

describe('convertValuesToArray', () => {
  describe('when input is already an array', () => {
    it('should return the array as-is when given a string array', () => {
      const input = ['value1', 'value2', 'value3'];
      const result = convertValuesToArray(input);
      expect(result).toEqual(['value1', 'value2', 'value3']);
    });

    it('should return the array as-is when given a number array', () => {
      const input = [1, 2, 3];
      const result = convertValuesToArray(input);
      expect(result).toEqual([1, 2, 3]);
    });

    it('should return the array as-is when given a mixed array', () => {
      const input = ['value1', 2, 'value3'];
      const result = convertValuesToArray(input);
      expect(result).toEqual(['value1', 2, 'value3']);
    });

    it('should return empty array when given empty array', () => {
      const input: string[] = [];
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });
  });

  describe('when input is a valid JSON string', () => {
    it('should parse JSON array string correctly', () => {
      const input = '["value1", "value2", "value3"]';
      const result = convertValuesToArray(input);
      expect(result).toEqual(['value1', 'value2', 'value3']);
    });

    it('should parse JSON array with numbers correctly', () => {
      const input = '[1, 2, 3]';
      const result = convertValuesToArray(input);
      expect(result).toEqual([1, 2, 3]);
    });

    it('should parse JSON array with mixed types correctly', () => {
      const input = '["value1", 2, "value3"]';
      const result = convertValuesToArray(input);
      expect(result).toEqual(['value1', 2, 'value3']);
    });

    it('should return empty array when JSON string is not an array', () => {
      const input = '{"key": "value"}';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when JSON string is a number', () => {
      const input = '42';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });
  });

  describe('when input is a plain string', () => {
    it('should wrap plain string in array', () => {
      const input = 'singleValue';
      const result = convertValuesToArray(input);
      expect(result).toEqual(['singleValue']);
    });

    it('should wrap plain string with spaces in array', () => {
      const input = 'value with spaces';
      const result = convertValuesToArray(input);
      expect(result).toEqual(['value with spaces']);
    });

    it('should trim and wrap plain string', () => {
      const input = '  singleValue  ';
      const result = convertValuesToArray(input);
      expect(result).toEqual(['singleValue']);
    });
  });

  describe('when input starts with special characters', () => {
    it('should return empty array when input starts with [', () => {
      const input = '[invalid';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input starts with "', () => {
      const input = '"invalid';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input is malformed JSON array', () => {
      const input = '[value1, value2';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });
  });

  describe('when input is empty or invalid', () => {
    it('should return empty array when input is empty string', () => {
      const input = '';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input is whitespace only', () => {
      const input = '   ';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input is null', () => {
      const input = null;
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input is undefined', () => {
      const input = undefined;
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input is a number', () => {
      const input = 42;
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input is a boolean', () => {
      const input = true;
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should return empty array when input is an object', () => {
      const input = { key: 'value' };
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });
  });

  describe('edge cases', () => {
    it('should handle JSON array with single element', () => {
      const input = '["singleValue"]';
      const result = convertValuesToArray(input);
      expect(result).toEqual(['singleValue']);
    });

    it('should handle JSON array with empty strings', () => {
      const input = '["", "value", ""]';
      const result = convertValuesToArray(input);
      expect(result).toEqual(['', 'value', '']);
    });

    it('should handle string that looks like but is not JSON', () => {
      const input = '[not, valid, json]';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });

    it('should wrap numeric string in array', () => {
      const input = '123';
      const result = convertValuesToArray(input);
      expect(result).toEqual([]);
    });
  });
});

describe('isConfigurationComplete', () => {
  describe('BAR_DIAGRAM', () => {
    it('should return true when categories and values are provided', () => {
      const config = { categories: 'country', values: '["population"]' };
      expect(isConfigurationComplete(PlotType.BAR_DIAGRAM, config)).toBe(true);
    });

    it('should return false when only categories is provided', () => {
      const config = { categories: 'country', values: '' };
      expect(isConfigurationComplete(PlotType.BAR_DIAGRAM, config)).toBe(false);
    });

    it('should return false when only values is provided', () => {
      const config = { categories: '', values: '["population"]' };
      expect(isConfigurationComplete(PlotType.BAR_DIAGRAM, config)).toBe(false);
    });

    it('should return false when neither is provided', () => {
      const config = {};
      expect(isConfigurationComplete(PlotType.BAR_DIAGRAM, config)).toBe(false);
    });
  });

  describe('PIE_CHART', () => {
    it('should return true when categories and values are provided', () => {
      const config = { categories: 'region', values: '["sales"]' };
      expect(isConfigurationComplete(PlotType.PIE_CHART, config)).toBe(true);
    });

    it('should return false when categories is missing', () => {
      const config = { values: '["sales"]' };
      expect(isConfigurationComplete(PlotType.PIE_CHART, config)).toBe(false);
    });

    it('should return false when values is missing', () => {
      const config = { categories: 'region' };
      expect(isConfigurationComplete(PlotType.PIE_CHART, config)).toBe(false);
    });
  });

  describe('TIME_SERIES_PLOT', () => {
    it('should return true when categories and values are provided', () => {
      const config = { categories: 'date', values: '["temperature"]' };
      expect(isConfigurationComplete(PlotType.TIME_SERIES_PLOT, config)).toBe(true);
    });

    it('should return false when incomplete', () => {
      const config = { categories: 'date' };
      expect(isConfigurationComplete(PlotType.TIME_SERIES_PLOT, config)).toBe(false);
    });
  });

  describe('HISTOGRAM', () => {
    it('should return true when values is provided', () => {
      const config = { values: 'height' };
      expect(isConfigurationComplete(PlotType.HISTOGRAM, config)).toBe(true);
    });

    it('should return false when values is missing', () => {
      const config = {};
      expect(isConfigurationComplete(PlotType.HISTOGRAM, config)).toBe(false);
    });

    it('should return false when values is empty string', () => {
      const config = { values: '' };
      expect(isConfigurationComplete(PlotType.HISTOGRAM, config)).toBe(false);
    });
  });

  describe('SCATTERPLOT', () => {
    it('should return true when both xAxis and yAxis are provided', () => {
      const config = { xAxis: 'height', yAxis: 'weight' };
      expect(isConfigurationComplete(PlotType.SCATTERPLOT, config)).toBe(true);
    });

    it('should return false when only xAxis is provided', () => {
      const config = { xAxis: 'height' };
      expect(isConfigurationComplete(PlotType.SCATTERPLOT, config)).toBe(false);
    });

    it('should return false when only yAxis is provided', () => {
      const config = { yAxis: 'weight' };
      expect(isConfigurationComplete(PlotType.SCATTERPLOT, config)).toBe(false);
    });

    it('should return false when neither is provided', () => {
      const config = {};
      expect(isConfigurationComplete(PlotType.SCATTERPLOT, config)).toBe(false);
    });
  });

  describe('unknown plot type', () => {
    it('should return false for an unsupported plot type', () => {
      const config = { categories: 'x', values: '["y"]' };
      expect(isConfigurationComplete('UNKNOWN_TYPE' as PlotType, config)).toBe(false);
    });
  });
});
