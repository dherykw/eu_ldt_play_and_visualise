// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it, vi } from 'vitest';
import buildTimeSeriesConfig from '../../../../../src/services/plots/generators/timeSeriesGenerator';

vi.mock('../../../../../src/services/plots/generators/shared', () => ({
  convertValuesToArray: (values: any) =>
    Array.isArray(values) ? values : [values],
  DEFAULT_COLORS: [
    'rgba(54, 162, 235, 1)',
    'rgba(255, 99, 132, 1)',
    'rgba(255, 206, 86, 1)',
    'rgba(75, 192, 192, 1)',
    'rgba(153, 102, 255, 1)',
    'rgba(255, 159, 64, 1)',
  ],
}));

describe('buildTimeSeriesConfig', () => {
  it('should throw error if categories field is missing', () => {
    const plot = { configuration: { values: 'val' } };
    expect(() => buildTimeSeriesConfig(plot, [])).toThrow(
      'Both categories and values fields are required for time series plot'
    );
  });

  it('should throw error if values field is missing', () => {
    const plot = { configuration: { categories: 'cat' } };
    expect(() => buildTimeSeriesConfig(plot, [])).toThrow(
      'Both categories and values fields are required for time series plot'
    );
  });

  it('should throw error if data is empty', () => {
    const plot = { configuration: { categories: 'cat', values: 'val' } };
    expect(() => buildTimeSeriesConfig(plot, [])).toThrow(
      'No data available for time series plot'
    );
  });

  it('should generate config for single value field', () => {
    const plot = {
      configuration: {
        categories: 'date',
        values: 'value',
        title: 'Test Time Series',
        xAxisTitle: 'Date',
        yAxisTitle: 'Value',
      },
      name: 'PlotName',
    };
    const data = [
      { date: '2023-01-01', value: 10 },
      { date: '2023-01-02', value: 20 },
      { date: '2023-01-03', value: 30 },
    ];
    const result = buildTimeSeriesConfig(plot, data);
    expect(result.type).toBe('line');
    expect(result.title).toBe('Test Time Series');
    expect(result.labels.length).toBe(3);
    expect(result.labels[0]).toEqual(new Date('2023-01-01'));
    expect(result.datasets.length).toBe(1);
    expect(result.datasets[0].label).toBe('value');
    expect(result.datasets[0].data).toEqual([10, 20, 30]);
    expect(result.xAxisTitle).toBe('Date');
    expect(result.yAxisTitle).toBe('Value');
  });

  it('should generate config for multiple value fields', () => {
    const plot = {
      configuration: {
        categories: 'date',
        values: ['val1', 'val2'],
      },
    };
    const data = [
      { date: '2023-01-01', val1: 10, val2: 5 },
      { date: '2023-01-02', val1: 20, val2: 7 },
      { date: '2023-01-03', val1: 30, val2: 2 },
    ];
    const result = buildTimeSeriesConfig(plot, data);
    expect(result.labels.length).toBe(3);
    expect(result.datasets.length).toBe(2);
    expect(result.datasets[0].label).toBe('val1');
    expect(result.datasets[0].data).toEqual([10, 20, 30]);
    expect(result.datasets[1].label).toBe('val2');
    expect(result.datasets[1].data).toEqual([5, 7, 2]);
  });

  it('should use plot.name if title is not set', () => {
    const plot = {
      configuration: {
        categories: 'date',
        values: 'val',
      },
      name: 'PlotName',
    };
    const data = [{ date: '2023-01-01', val: 1 }];
    const result = buildTimeSeriesConfig(plot, data);
    expect(result.title).toBe('PlotName');
  });

  it('should use default title if not set', () => {
    const plot = {
      configuration: {
        categories: 'date',
        values: 'val',
      },
    };
    const data = [{ date: '2023-01-01', val: 1 }];
    const result = buildTimeSeriesConfig(plot, data);
    expect(result.title).toBe('Time Series: val over date');
  });

  it('should handle null and undefined values', () => {
    const plot = {
      configuration: {
        categories: 'date',
        values: 'val',
      },
    };
    const data = [
      { date: '2023-01-01', val: 10 },
      { date: '2023-01-02', val: null },
      { date: '2023-01-03', val: undefined },
      { date: '2023-01-04', val: 40 },
    ];
    const result = buildTimeSeriesConfig(plot, data);
    expect(result.datasets[0].data).toEqual([10, null, null, 40]);
  });

  it('should handle non-numeric values as null', () => {
    const plot = {
      configuration: {
        categories: 'date',
        values: 'val',
      },
    };
    const data = [
      { date: '2023-01-01', val: 10 },
      { date: '2023-01-02', val: 'invalid' },
      { date: '2023-01-03', val: 30 },
    ];
    const result = buildTimeSeriesConfig(plot, data);
    expect(result.datasets[0].data).toEqual([10, null, 30]);
  });
});
