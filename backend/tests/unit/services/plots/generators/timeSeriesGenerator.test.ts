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

  describe('epoch millisecond timestamps', () => {
    it('should convert epoch ms numbers to Date objects', () => {
      const plot = {
        configuration: {
          categories: 'time',
          values: 'val',
        },
      };
      const data = [
        { time: 1774600409552, val: 10 },
        { time: 1774600286490, val: 20 },
        { time: 1774600235300, val: 30 },
      ];
      const result = buildTimeSeriesConfig(plot, data);
      expect(result.labels).toHaveLength(3);
      result.labels.forEach((label) => {
        expect(label instanceof Date).toBe(true);
      });
      expect(result.labels[0]).toEqual(new Date(1774600409552));
      expect(result.labels[1]).toEqual(new Date(1774600286490));
      expect(result.labels[2]).toEqual(new Date(1774600235300));
    });

    it('should convert epoch ms strings to Date objects', () => {
      const plot = {
        configuration: {
          categories: 'time',
          values: 'val',
        },
      };
      const data = [
        { time: '1774600409552', val: 10 },
        { time: '1774600286490', val: 20 },
      ];
      const result = buildTimeSeriesConfig(plot, data);
      result.labels.forEach((label) => {
        expect(label instanceof Date).toBe(true);
      });
      expect(result.labels[0]).toEqual(new Date(1774600409552));
    });

    it('should not treat small numbers as epoch ms', () => {
      const plot = {
        configuration: {
          categories: 'year',
          values: 'val',
        },
      };
      const data = [
        { year: 2020, val: 10 },
        { year: 2021, val: 20 },
      ];
      const result = buildTimeSeriesConfig(plot, data);
      expect(result.labels).toHaveLength(2);
      result.labels.forEach((label) => {
        expect(label instanceof Date).toBe(true);
      });
    });

    it('should return correct datasets with epoch ms labels', () => {
      const plot = {
        configuration: {
          categories: 'time',
          values: ['val1', 'val2'],
        },
      };
      const data = [
        { time: 1774600409552, val1: 10, val2: 5 },
        { time: 1774600286490, val1: 20, val2: 7 },
      ];
      const result = buildTimeSeriesConfig(plot, data);
      expect(result.datasets).toHaveLength(2);
      expect(result.datasets[0].data).toEqual([10, 20]);
      expect(result.datasets[1].data).toEqual([5, 7]);
    });
  });
});
