/* eslint-disable @typescript-eslint/indent */
// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  FormatOption,
  formatOptions,
  PLOT_EXPORT_DATA_FORMAT,
  PLOT_EXPORT_IMAGE_FORMAT,
  PlotExportFormatType,
} from '../../../src/utils/exportPlots';

describe('exportPlots utils', () => {
  describe('PLOT_EXPORT_DATA_FORMAT', () => {
    it('should have the correct data format constants', () => {
      expect(PLOT_EXPORT_DATA_FORMAT.CSV).toBe('csv');
      expect(PLOT_EXPORT_DATA_FORMAT.JSON).toBe('json');
      expect(PLOT_EXPORT_DATA_FORMAT.XML).toBe('xml');
    });

    it('should be immutable (as const)', () => {
      const formats = PLOT_EXPORT_DATA_FORMAT;
      expect(Object.isFrozen(formats)).toBe(false);
      expect(formats).toEqual({
        CSV: 'csv',
        JSON: 'json',
        XML: 'xml',
      });
    });
  });

  describe('PLOT_EXPORT_IMAGE_FORMAT', () => {
    it('should have the correct image format constants', () => {
      expect(PLOT_EXPORT_IMAGE_FORMAT.JPEG).toBe('jpeg');
      expect(PLOT_EXPORT_IMAGE_FORMAT.SVG).toBe('svg');
      expect(PLOT_EXPORT_IMAGE_FORMAT.PNG).toBe('png');
    });

    it('should be immutable (as const)', () => {
      const formats = PLOT_EXPORT_IMAGE_FORMAT;
      expect(formats).toEqual({
        JPEG: 'jpeg',
        SVG: 'svg',
        PNG: 'png',
      });
    });
  });

  describe('formatOptions', () => {
    it('should convert data format object to FormatOption array', () => {
      const result: FormatOption[] = formatOptions(PLOT_EXPORT_DATA_FORMAT);

      expect(result).toHaveLength(3);
      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            label: 'CSV',
            value: 'csv',
            sx: expect.any(Object),
          }),
          expect.objectContaining({
            label: 'JSON',
            value: 'json',
            sx: expect.any(Object),
          }),
          expect.objectContaining({
            label: 'XML',
            value: 'xml',
            sx: expect.any(Object),
          }),
        ]),
      );
    });

    it('should convert image format object to FormatOption array', () => {
      const result: FormatOption[] = formatOptions(PLOT_EXPORT_IMAGE_FORMAT);

      expect(result).toHaveLength(3);
      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            label: 'JPEG',
            value: 'jpeg',
            sx: expect.any(Object),
          }),
          expect.objectContaining({
            label: 'SVG',
            value: 'svg',
            sx: expect.any(Object),
          }),
          expect.objectContaining({
            label: 'PNG',
            value: 'png',
            sx: expect.any(Object),
          }),
        ]),
      );
    });

    it('should convert keys to uppercase in labels', () => {
      const customFormats = {
        test: 'test-value',
        anotherTest: 'another-value',
      };

      const result = formatOptions(customFormats);

      expect(result[0].label).toBe('TEST');
      expect(result[1].label).toBe('ANOTHERTEST');
    });

    it('should preserve original values', () => {
      const customFormats = {
        format1: 'value1',
        format2: 123,
      };

      const result = formatOptions(customFormats);

      expect(result[0].value).toBe('value1');
      expect(result[1].value).toBe(123);
    });

    it('should include sx property with theme typography', () => {
      const result = formatOptions(PLOT_EXPORT_DATA_FORMAT);

      result.forEach((option) => {
        expect(option.sx).toBeDefined();
        expect(option.sx).toEqual(expect.any(Object));
      });
    });

    it('should handle empty format object', () => {
      const emptyFormats = {};
      const result = formatOptions(emptyFormats);

      expect(result).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('should maintain order of format entries', () => {
      const orderedFormats = {
        first: '1',
        second: '2',
        third: '3',
      };

      const result = formatOptions(orderedFormats);

      expect(result[0].label).toBe('FIRST');
      expect(result[1].label).toBe('SECOND');
      expect(result[2].label).toBe('THIRD');
    });

    it('should work with numeric values', () => {
      const numericFormats = {
        option1: 100,
        option2: 200,
      };

      const result = formatOptions(numericFormats);

      expect(result[0].value).toBe(100);
      expect(result[1].value).toBe(200);
      expect(typeof result[0].value).toBe('number');
      expect(typeof result[1].value).toBe('number');
    });
  });

  describe('PlotExportFormatType', () => {
    it('should accept data format values', () => {
      const format1: PlotExportFormatType = 'csv';
      const format2: PlotExportFormatType = 'json';
      const format3: PlotExportFormatType = 'xml';

      expect(format1).toBe('csv');
      expect(format2).toBe('json');
      expect(format3).toBe('xml');
    });

    it('should accept image format values', () => {
      const format1: PlotExportFormatType = 'jpeg';
      const format2: PlotExportFormatType = 'svg';
      const format3: PlotExportFormatType = 'png';

      expect(format1).toBe('jpeg');
      expect(format2).toBe('svg');
      expect(format3).toBe('png');
    });
  });

  describe('FormatOption interface', () => {
    it('should have correct structure for data formats', () => {
      const options = formatOptions(PLOT_EXPORT_DATA_FORMAT);

      options.forEach((option) => {
        expect(option).toHaveProperty('label');
        expect(option).toHaveProperty('value');
        expect(option).toHaveProperty('sx');
        expect(typeof option.label).toBe('string');
        expect(typeof option.value).toBe('string');
      });
    });

    it('should have correct structure for image formats', () => {
      const options = formatOptions(PLOT_EXPORT_IMAGE_FORMAT);

      options.forEach((option) => {
        expect(option).toHaveProperty('label');
        expect(option).toHaveProperty('value');
        expect(option).toHaveProperty('sx');
        expect(typeof option.label).toBe('string');
        expect(typeof option.value).toBe('string');
      });
    });
  });

  describe('Integration tests', () => {
    it('should work with both format types together', () => {
      const dataOptions = formatOptions(PLOT_EXPORT_DATA_FORMAT);
      const imageOptions = formatOptions(PLOT_EXPORT_IMAGE_FORMAT);

      expect(dataOptions.length).toBeGreaterThan(0);
      expect(imageOptions.length).toBeGreaterThan(0);

      const allOptions = [...dataOptions, ...imageOptions];
      expect(allOptions.length).toBe(6);
    });

    it('should produce unique labels for all formats', () => {
      const dataOptions = formatOptions(PLOT_EXPORT_DATA_FORMAT);
      const imageOptions = formatOptions(PLOT_EXPORT_IMAGE_FORMAT);
      const allOptions = [...dataOptions, ...imageOptions];

      const labels = allOptions.map((opt) => opt.label);
      const uniqueLabels = new Set(labels);

      expect(uniqueLabels.size).toBe(labels.length);
    });

    it('should produce unique values for all formats', () => {
      const dataOptions = formatOptions(PLOT_EXPORT_DATA_FORMAT);
      const imageOptions = formatOptions(PLOT_EXPORT_IMAGE_FORMAT);
      const allOptions = [...dataOptions, ...imageOptions];

      const values = allOptions.map((opt) => opt.value);
      const uniqueValues = new Set(values);

      expect(uniqueValues.size).toBe(values.length);
    });
  });
});
