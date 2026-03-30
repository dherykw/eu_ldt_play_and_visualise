// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import getHistogramChartData from '../../../../../src/pages/Plots/utils/histogram/HistrogramDataProcessor';
import { DataItem } from '../../../../../src/pages/Plots/utils/shared';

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

  it('returns empty data when values column is missing or data is empty', () => {
    const configNoValues = { title: 'No Values' } as unknown as ConfigurationModel;
    const configEmptyData = {
      values: 'energy',
      title: 'Empty Data',
    } as unknown as ConfigurationModel;

    expect(getHistogramChartData(configNoValues, mockData).datasets).toEqual([]);
    expect(getHistogramChartData(configEmptyData, []).datasets).toEqual([]);
  });

  it('uses default intervals and calculates bins properly', () => {
    const config = {
      values: 'energy',
      histogramStyle: 'VERTICAL',
      frequencyType: 'ABSOLUTE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.type).toBe('bar');
    expect(result.labels).toHaveLength(10);

    const dataArray = result.datasets[0].data as Array<number | null>;

    const sum = dataArray.reduce((acc: number, val) => {
      if (typeof val === 'number') {
        return acc + val;
      }
      return acc;
    }, 0);

    expect(sum).toBe(mockData.length);
  });

  it('uses specified intervals for bins and builds correct bin labels', () => {
    const config = {
      values: 'energy',
      interval: '5',
      histogramStyle: 'VERTICAL',
      frequencyType: 'ABSOLUTE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.labels).toHaveLength(5);
    expect(result.labels[0]).toMatch(/^\d+\.\d+-\d+\.\d+$/);
  });

  it('falls back to default interval for invalid or zero or negative intervals', () => {
    const badIntervals = ['invalid', '0', '-3'];

    badIntervals.forEach((interval) => {
      const config = {
        values: 'energy',
        interval,
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      } as unknown as ConfigurationModel;

      const result = getHistogramChartData(config, mockData);

      expect(result.labels).toHaveLength(10);
    });
  });

  it('clamps interval to 100 when a larger value is provided', () => {
    const config = {
      values: 'energy',
      interval: '500',
      histogramStyle: 'VERTICAL',
      frequencyType: 'ABSOLUTE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.labels.length).toBeLessThanOrEqual(100);
  });

  it('computes min/max correctly and respects configured min/max if valid', () => {
    const config = {
      values: 'cost',
      interval: '4',
      minValue: '0',
      maxValue: '60000',
      histogramStyle: 'VERTICAL',
      frequencyType: 'ABSOLUTE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.type).toBe('bar');
    expect(result.labels[0].startsWith('0.00')).toBe(true);
  });

  it('falls back to data min/max if minValue >= maxValue or invalid', () => {
    const configs = [
      {
        values: 'energy',
        interval: '4',
        minValue: '1000',
        maxValue: '50',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      },
      {
        values: 'energy',
        interval: '4',
        minValue: 'invalid',
        maxValue: 'also-invalid',
        histogramStyle: 'VERTICAL',
        frequencyType: 'ABSOLUTE',
      },
    ];

    configs.forEach((config) => {
      const result = getHistogramChartData(config as unknown as ConfigurationModel, mockData);
      expect(result.type).toBe('bar');
      const startBin = Number.parseFloat(result.labels[0].split('-')[0]);
      expect(startBin).toBe(100);
    });
  });

  it('creates horizontal histogram with reversed data and labels, swapping axis titles', () => {
    const config = {
      values: 'energy',
      interval: '5',
      histogramStyle: 'HORIZONTAL',
      frequencyType: 'ABSOLUTE',
      xAxisTitle: 'X Title',
      yAxisTitle: 'Y Title',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.indexAxis).toBe('y');

    const ascendingLabels = [...result.labels].reverse();
    const expectedLabels = [
      '100.00-180.00',
      '180.00-260.00',
      '260.00-340.00',
      '340.00-420.00',
      '420.00-500.00',
    ];
    expect(ascendingLabels).toEqual(expectedLabels);

    expect(result.xAxisTitle).toBe('Y Title');
    expect(result.yAxisTitle).toBe('X Title');
    expect(typeof result.datasets[0].data[0]).toBe('number');
  });

  it('calculates relative frequency correctly', () => {
    const config = {
      values: 'cost',
      interval: '5',
      histogramStyle: 'VERTICAL',
      frequencyType: 'RELATIVE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.type).toBe('bar');
    const frequencies = result.datasets[0].data as number[];
    const totalPercentage = frequencies.reduce((sum, freq) => sum + freq, 0);
    expect(totalPercentage).toBeCloseTo(100, 1);
  });

  it('defaults frequencyType to absolute when not specified', () => {
    const config = {
      values: 'energy',
      interval: '5',
      histogramStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.type).toBe('bar');
  });

  it('filters out non-numeric values', () => {
    const mixedData: DataItem[] = [{ value: 100 }, { value: 'invalid' }, { value: 200 }];

    const config = {
      values: 'value',
      interval: '3',
      histogramStyle: 'VERTICAL',
      frequencyType: 'ABSOLUTE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mixedData);

    expect(result.datasets.length).toBe(1);
    const totalFreq = (result.datasets[0].data as number[]).reduce((a, b) => a + b, 0);
    expect(totalFreq).toBe(2);
  });

  it('returns empty datasets if no numeric values after filtering by min/max', () => {
    const config = {
      values: 'energy',
      minValue: '1000',
      maxValue: '2000',
      interval: '5',
      histogramStyle: 'VERTICAL',
      frequencyType: 'ABSOLUTE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);

    expect(result.datasets).toEqual([]);
    expect(result.labels).toEqual([]);
  });

  it('sets dataset properties correctly', () => {
    const config = {
      values: 'energy',
      interval: '5',
      histogramStyle: 'VERTICAL',
      frequencyType: 'ABSOLUTE',
    } as unknown as ConfigurationModel;

    const result = getHistogramChartData(config, mockData);
    const dataset = result.datasets[0];

    expect(dataset.backgroundColor).toBe('rgba(75, 192, 192, 0.7)');
    expect(dataset.borderColor).toBe('rgba(75, 192, 192, 1)');
    expect(dataset.borderWidth).toBe(1);
    expect(dataset.barPercentage).toBe(1);
    expect(dataset.categoryPercentage).toBe(1);
  });
});
