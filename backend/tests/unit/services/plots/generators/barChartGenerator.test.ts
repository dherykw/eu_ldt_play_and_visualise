// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it, vi } from 'vitest';
import buildBarChartConfig from '../../../../../src/services/plots/generators/barChartGenerator';

vi.mock('../../../../../src/services/plots/generators/shared', () => ({
  convertValuesToArray: (values: any) =>
    Array.isArray(values) ? values : [values],
  DEFAULT_COLORS: [
    'rgba(54, 162, 235, 0.7)',
    'rgba(255, 99, 132, 0.7)',
    'rgba(255, 206, 86, 0.7)',
    'rgba(75, 192, 192, 0.7)',
    'rgba(153, 102, 255, 0.7)',
    'rgba(255, 159, 64, 0.7)',
  ],
}));

describe('buildBarChartConfig', () => {
  it('should throw error if categories field is missing', () => {
    const plot = { configuration: { values: 'value' } };
    expect(() => buildBarChartConfig(plot, [])).toThrow(
      'No categories field specified in configuration'
    );
  });

  it('should throw error if values field is missing', () => {
    const plot = { configuration: { categories: 'cat' } };
    expect(() => buildBarChartConfig(plot, [])).toThrow(
      'No values field specified in configuration'
    );
  });

  it('should generate config for single value field', () => {
    const plot = {
      configuration: {
        categories: 'cat',
        values: 'val',
        title: 'Test Chart',
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
      },
      name: 'PlotName',
    };
    const data = [
      { cat: 'A', val: 10 },
      { cat: 'B', val: 20 },
      { cat: 'A', val: 5 },
    ];
    const result = buildBarChartConfig(plot, data);
    expect(result.type).toBe('bar');
    expect(result.title).toBe('Test Chart');
    expect(result.labels).toEqual(['A', 'B']);
    expect(result.datasets.length).toBe(1);
    expect(result.datasets[0].label).toBe('val');
    expect(result.datasets[0].data).toEqual([15, 20]);
    expect(result.xAxisTitle).toBe('X Axis');
    expect(result.yAxisTitle).toBe('Y Axis');
    expect(result.indexAxis).toBe('x');
  });

  it('should generate config for multiple value fields', () => {
    const plot = {
      configuration: {
        categories: 'cat',
        values: ['val1', 'val2'],
        title: 'Multi Chart',
      },
    };
    const data = [
      { cat: 'A', val1: 10, val2: 5 },
      { cat: 'B', val1: 20, val2: 7 },
      { cat: 'A', val1: 5, val2: 2 },
    ];
    const result = buildBarChartConfig(plot, data);
    expect(result.labels).toEqual(['A', 'B']);
    expect(result.datasets.length).toBe(2);
    expect(result.datasets[0].label).toBe('val1');
    expect(result.datasets[0].data).toEqual([15, 20]);
    expect(result.datasets[1].label).toBe('val2');
    expect(result.datasets[1].data).toEqual([7, 7]);
  });

  it('should use plot.name if title is not set', () => {
    const plot = {
      configuration: {
        categories: 'cat',
        values: 'val',
      },
      name: 'PlotName',
    };
    const data = [{ cat: 'A', val: 1 }];
    const result = buildBarChartConfig(plot, data);
    expect(result.title).toBe('PlotName');
  });

  it('should use default title if not set', () => {
    const plot = {
      configuration: {
        categories: 'cat',
        values: 'val',
      },
    };
    const data = [{ cat: 'A', val: 1 }];
    const result = buildBarChartConfig(plot, data);
    expect(result.title).toBe('Bar Chart');
  });

  it('should set indexAxis to y for horizontal bar', () => {
    const plot = {
      configuration: {
        categories: 'cat',
        values: 'val',
        barStyle: 'HORIZONTAL',
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
      },
    };
    const data = [{ cat: 'A', val: 1 }];
    const result = buildBarChartConfig(plot, data);
    expect(result.indexAxis).toBe('y');
    expect(result.xAxisTitle).toBe('Y');
    expect(result.yAxisTitle).toBe('X');
  });
});
