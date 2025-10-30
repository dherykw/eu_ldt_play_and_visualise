// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import getPieChartData from '../../../../../src/pages/Plots/utils/pieChart/PieChartDataProcessor';
import { DataItem, DEFAULT_COLORS } from '../../../../../src/pages/Plots/utils/shared';

// Mock convertValuesToArray from shared
jest.mock('../../../../../src/pages/Plots/utils/shared', () => {
  const actual = jest.requireActual('../../../../../src/pages/Plots/utils/shared');
  return {
    ...actual,
    convertValuesToArray: jest.fn((values: string | string[]) => {
      if (Array.isArray(values)) {
        return values;
      }
      return [values];
    }),
  };
});

describe('getPieChartData', () => {
  const mockData: DataItem[] = [
    { category: 'Residential', value: 150, region: 'North' },
    { category: 'Commercial', value: 250, region: 'South' },
    { category: 'Industrial', value: 400, region: 'East' },
    { category: 'Public', value: 100, region: 'West' },
  ];

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Basic functionality', () => {
    it('returns correct structure with title', () => {
      const configuration = {
        title: 'Energy Distribution by Category',
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.title).toBe('Energy Distribution by Category');
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('returns empty string for title when not provided', () => {
      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.title).toBe('');
    });

    it('returns empty data array when neither categories nor legend is provided', () => {
      const configuration = {
        title: 'Empty Pie Chart',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data).toEqual([]);
    });

    it('returns empty data array when values is not provided', () => {
      const configuration = {
        title: 'Empty Pie Chart',
        categories: 'category',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data).toEqual([]);
    });
  });

  describe('Pie chart using categories', () => {
    it('creates pie chart with correct labels from categories', () => {
      const configuration = {
        title: 'Distribution by Category',
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].labels).toEqual(['Residential', 'Commercial', 'Industrial', 'Public']);
    });

    it('creates pie chart with correct values from categories', () => {
      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].values).toEqual([150, 250, 400, 100]);
    });

    it('sets correct type as pie', () => {
      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].type).toBe('pie');
    });

    it('applies colors from DEFAULT_COLORS', () => {
      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].marker.colors).toEqual(DEFAULT_COLORS.slice(0, 4));
      expect(result.data[0].marker.colors).toHaveLength(4);
    });

    it('uses only first value column when multiple values provided', () => {
      const configuration = {
        categories: 'category',
        values: ['value', 'region'],
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].values).toEqual([150, 250, 400, 100]);
      expect(result.data).toHaveLength(1);
    });
  });

  describe('Pie chart using legend', () => {
    it('creates pie chart with correct labels from legend', () => {
      const configuration = {
        title: 'Distribution by Region',
        legend: 'region',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].labels).toEqual(['North', 'South', 'East', 'West']);
    });

    it('creates pie chart with correct values from legend', () => {
      const configuration = {
        legend: 'region',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].values).toEqual([150, 250, 400, 100]);
    });

    it('sets correct type as pie when using legend', () => {
      const configuration = {
        legend: 'region',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].type).toBe('pie');
    });

    it('applies colors from DEFAULT_COLORS when using legend', () => {
      const configuration = {
        legend: 'region',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].marker.colors).toEqual(DEFAULT_COLORS.slice(0, 4));
    });
  });

  describe('Priority between categories and legend', () => {
    it('prioritizes categories over legend when both are provided', () => {
      const configuration = {
        categories: 'category',
        legend: 'region',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].labels).toEqual(['Residential', 'Commercial', 'Industrial', 'Public']);
      expect(result.data[0].labels).not.toEqual(['North', 'South', 'East', 'West']);
    });
  });

  describe('Data with different sizes', () => {
    it('handles single data point', () => {
      const singleData: DataItem[] = [{ category: 'Residential', value: 150 }];

      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, singleData);

      expect(result.data[0].labels).toEqual(['Residential']);
      expect(result.data[0].values).toEqual([150]);
      expect(result.data[0].marker.colors).toEqual([DEFAULT_COLORS[0]]);
    });

    it('limits colors to DEFAULT_COLORS length when data exceeds available colors', () => {
      const manyData: DataItem[] = Array.from({ length: 10 }, (_, i) => ({
        category: `Category${i}`,
        value: (i + 1) * 10,
      }));

      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, manyData);

      expect(result.data[0].labels).toHaveLength(10);
      expect(result.data[0].values).toHaveLength(10);
      expect(result.data[0].marker.colors).toHaveLength(DEFAULT_COLORS.length);
      expect(result.data[0].marker.colors).toEqual(DEFAULT_COLORS);
    });

    it('handles empty data array', () => {
      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, []);

      expect(result.data[0].labels).toEqual([]);
      expect(result.data[0].values).toEqual([]);
      expect(result.data[0].marker.colors).toEqual([]);
    });
  });

  describe('Data types', () => {
    it('handles numeric labels', () => {
      const numericData: DataItem[] = [
        { id: 1, value: 100 },
        { id: 2, value: 200 },
        { id: 3, value: 300 },
      ];

      const configuration = {
        categories: 'id',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, numericData);

      expect(result.data[0].labels).toEqual([1, 2, 3]);
      expect(result.data[0].values).toEqual([100, 200, 300]);
    });

    it('handles string values', () => {
      const stringValueData: DataItem[] = [
        { category: 'A', value: '100' },
        { category: 'B', value: '200' },
        { category: 'C', value: '300' },
      ];

      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, stringValueData);

      expect(result.data[0].values).toEqual(['100', '200', '300']);
    });

    it('handles mixed type labels', () => {
      const mixedData: DataItem[] = [
        { label: 'First', value: 100 },
        { label: 2, value: 200 },
        { label: 'Third', value: 300 },
      ];

      const configuration = {
        categories: 'label',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mixedData);

      expect(result.data[0].labels).toEqual(['First', 2, 'Third']);
    });
  });

  describe('Color assignment', () => {
    it('assigns colors sequentially from DEFAULT_COLORS', () => {
      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, mockData);

      expect(result.data[0].marker.colors[0]).toBe(DEFAULT_COLORS[0]);
      expect(result.data[0].marker.colors[1]).toBe(DEFAULT_COLORS[1]);
      expect(result.data[0].marker.colors[2]).toBe(DEFAULT_COLORS[2]);
      expect(result.data[0].marker.colors[3]).toBe(DEFAULT_COLORS[3]);
    });

    it('limits colors to data length when data is smaller than DEFAULT_COLORS', () => {
      const smallData: DataItem[] = [
        { category: 'A', value: 100 },
        { category: 'B', value: 200 },
      ];

      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getPieChartData(configuration, smallData);

      expect(result.data[0].marker.colors).toHaveLength(2);
      expect(result.data[0].marker.colors).toEqual(DEFAULT_COLORS.slice(0, 2));
    });
  });
});
