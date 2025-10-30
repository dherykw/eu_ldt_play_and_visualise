// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import getHistogramChartData from '../../../../../src/pages/Plots/utils/histogram/HistrogramDataProcessor';
import { DataItem, DEFAULT_COLORS } from '../../../../../src/pages/Plots/utils/shared';

describe('getHistogramChartData', () => {
  const mockData: DataItem[] = [
    { id: 1, energy: 100, cost: 10000, category: 'residential' },
    { id: 2, energy: 150, cost: 15000, category: 'commercial' },
    { id: 3, energy: 200, cost: 20000, category: 'industrial' },
    { id: 4, energy: 250, cost: 25000, category: 'residential' },
    { id: 5, energy: 300, cost: 30000, category: 'commercial' },
    { id: 6, energy: 350, cost: 35000, category: 'industrial' },
    { id: 7, energy: 400, cost: 40000, category: 'residential' },
    { id: 8, energy: 450, cost: 45000, category: 'commercial' },
    { id: 9, energy: 500, cost: 50000, category: 'industrial' },
  ];

  describe('Basic functionality', () => {
    it('returns correct structure with title and axis labels', () => {
      const configuration = {
        title: 'Energy Distribution',
        values: 'energy',
        interval: '5',
        xAxisTitle: 'Energy Range (kWh)',
        yAxisTitle: 'Number of Buildings',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.title).toBe('Energy Distribution');
      expect(result.xAxisTitle).toBe('Energy Range (kWh)');
      expect(result.yAxisTitle).toBe('Number of Buildings');
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('generates default title when not provided', () => {
      const configuration = {
        values: 'cost',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.title).toBe('Histogram of cost');
    });

    it('returns empty data when values column is not specified', () => {
      const configuration = {
        title: 'Empty Histogram',
        interval: '5',
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data).toEqual([]);
      expect(result.title).toBe('Empty Histogram');
      expect(result.xAxisTitle).toBe('X Axis');
      expect(result.yAxisTitle).toBe('Y Axis');
    });

    it('returns empty data when data array is empty', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, []);

      expect(result.data).toEqual([]);
    });

    it('returns empty data when all values are non-numeric', () => {
      const configuration = {
        values: 'category',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data).toEqual([]);
    });
  });

  describe('Bin calculation', () => {
    it('uses default interval of 10 when not specified', () => {
      const configuration = {
        values: 'energy',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].x).toHaveLength(10);
    });

    it('uses specified interval for number of bins', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].x).toHaveLength(5);
    });

    it('falls back to default when interval is invalid', () => {
      const configuration = {
        values: 'energy',
        interval: 'invalid',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].x).toHaveLength(10);
    });

    it('falls back to default when interval is zero', () => {
      const configuration = {
        values: 'energy',
        interval: '0',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].x).toHaveLength(10);
    });

    it('falls back to default when interval is negative', () => {
      const configuration = {
        values: 'energy',
        interval: '-5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].x).toHaveLength(10);
    });

    it('creates correct bin labels', () => {
      const configuration = {
        values: 'energy',
        interval: '4',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].x[0]).toMatch(/^\d+\.\d+-\d+\.\d+$/);
      expect(result.data[0].x).toHaveLength(4);
    });
  });

  describe('Min/Max value handling', () => {
    it('uses data min/max when not specified in configuration', () => {
      const configuration = {
        values: 'energy',
        interval: '4',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      const firstBinLabel = result.data[0].x[0] as string;
      const firstBinStart = Number.parseFloat(firstBinLabel.split('-')[0]);
      expect(firstBinStart).toBe(100);
    });

    it('uses configured min/max values when valid', () => {
      const configuration = {
        values: 'cost',
        interval: '4',
        minValue: '0',
        maxValue: '60000',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].x[0]).toContain('0.00');
    });

    it('falls back to data min/max when minValue >= maxValue', () => {
      const configuration = {
        values: 'energy',
        interval: '4',
        minValue: '1000',
        maxValue: '50',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      const firstBinLabel = result.data[0].x[0] as string;
      const firstBinStart = Number.parseFloat(firstBinLabel.split('-')[0]);
      expect(firstBinStart).toBe(100);
    });

    it('ignores invalid min/max values', () => {
      const configuration = {
        values: 'energy',
        interval: '4',
        minValue: 'invalid',
        maxValue: 'also-invalid',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      const firstBinLabel = result.data[0].x[0] as string;
      const firstBinStart = Number.parseFloat(firstBinLabel.split('-')[0]);
      expect(firstBinStart).toBe(100);
    });
  });

  describe('Vertical histogram', () => {
    it('creates vertical histogram with correct orientation', () => {
      const configuration = {
        values: 'cost',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].orientation).toBe('v');
      expect(typeof result.data[0].x[0]).toBe('string');
      expect(typeof result.data[0].y[0]).toBe('number');
    });

    it('calculates absolute frequency correctly', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      const totalFrequency = (result.data[0].y as number[]).reduce((sum, freq) => sum + freq, 0);
      expect(totalFrequency).toBe(mockData.length);
    });
  });

  describe('Horizontal histogram', () => {
    it('creates horizontal histogram with correct orientation', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'HORIZONTAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].orientation).toBe('h');
      expect(typeof result.data[0].x[0]).toBe('number');
      expect(typeof result.data[0].y[0]).toBe('string');
    });
  });

  describe('Frequency type', () => {
    it('calculates absolute frequency when ABSOLUTE', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].name).toContain('Frequency of energy');
      const frequencies = result.data[0].y as number[];
      expect(frequencies.every((f) => Number.isInteger(f))).toBe(true);
    });

    it('calculates relative frequency when RELATIVE', () => {
      const configuration = {
        values: 'cost',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'RELATIVE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].name).toContain('Relative Frequency (%) of cost');
      const frequencies = result.data[0].y as number[];
      const totalPercentage = frequencies.reduce((sum, freq) => sum + freq, 0);
      expect(totalPercentage).toBeCloseTo(100, 5);
    });

    it('defaults to absolute frequency when not specified', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].name).toContain('Frequency of energy');
    });
  });

  describe('Data processing', () => {
    it('converts string numbers to numeric values', () => {
      const stringData: DataItem[] = [{ value: '100' }, { value: '200' }, { value: '300' }];

      const configuration = {
        values: 'value',
        interval: '3',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, stringData);

      expect(result.data).toHaveLength(1);
      const totalFrequency = (result.data[0].y as number[]).reduce((sum, freq) => sum + freq, 0);
      expect(totalFrequency).toBe(3);
    });

    it('filters out non-numeric string values', () => {
      const mixedData: DataItem[] = [
        { value: 100 },
        { value: 'invalid' },
        { value: 200 },
        { value: 'also-invalid' },
        { value: 300 },
      ];

      const configuration = {
        values: 'value',
        interval: '3',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mixedData);

      const totalFrequency = (result.data[0].y as number[]).reduce((sum, freq) => sum + freq, 0);
      expect(totalFrequency).toBe(3);
    });

    it('handles edge case where value equals maxValue', () => {
      const edgeData: DataItem[] = [
        { value: 100 },
        { value: 200 },
        { value: 300 },
        { value: 400 },
        { value: 500 },
      ];

      const configuration = {
        values: 'value',
        interval: '4',
        minValue: '100',
        maxValue: '500',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, edgeData);

      const totalFrequency = (result.data[0].y as number[]).reduce((sum, freq) => sum + freq, 0);
      expect(totalFrequency).toBe(edgeData.length);
    });

    it('processes large numeric values correctly', () => {
      const configuration = {
        values: 'cost',
        interval: '3',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      const totalFrequency = (result.data[0].y as number[]).reduce((sum, freq) => sum + freq, 0);
      expect(totalFrequency).toBe(mockData.length);
    });
  });

  describe('Series properties', () => {
    it('sets correct type as bar', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].type).toBe('bar');
    });

    it('applies default color', () => {
      const configuration = {
        values: 'energy',
        interval: '5',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(configuration, mockData);

      expect(result.data[0].marker.color).toBe(DEFAULT_COLORS[0]);
    });
  });
});
