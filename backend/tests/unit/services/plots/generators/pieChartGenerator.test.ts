// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it, vi } from 'vitest';
import buildPieChartConfig from '../../../../../src/services/plots/generators/pieChartGenerator';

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

describe('buildPieChartConfig', () => {
  it('should throw error if legend and categories fields are missing', () => {
    const plot = { configuration: { values: 'value' } };
    expect(() => buildPieChartConfig(plot, [])).toThrow(
      'No legend or categories field specified in configuration'
    );
  });

  it('should throw error if values field is missing', () => {
    const plot = { configuration: { legend: 'leg' } };
    expect(() => buildPieChartConfig(plot, [])).toThrow(
      'No values field specified in configuration'
    );
  });

  it('should generate config for single value field using legend', () => {
    const plot = {
      configuration: {
        legend: 'category',
        values: 'amount',
        title: 'Test Pie Chart',
      },
      name: 'PlotName',
    };
    const data = [
      { category: 'A', amount: 30 },
      { category: 'B', amount: 70 },
      { category: 'A', amount: 20 },
    ];
    const result = buildPieChartConfig(plot, data);

    expect(result.type).toBe('pie');
    expect(result.title).toBe('Test Pie Chart');
    expect(result.labels).toEqual(['A (41.7%)', 'B (58.3%)']);
    expect(result.datasets.length).toBe(1);
    expect(result.datasets[0].label).toBe('amount');
    expect(result.datasets[0].data).toEqual([50, 70]);
    expect(result.datasets[0].backgroundColor.length).toBe(2);
    expect(result.datasets[0].borderColor.length).toBe(2);
    expect(result.datasets[0].borderWidth).toBe(1);
  });

  it('should generate config using categories if legend is not set', () => {
    const plot = {
      configuration: {
        categories: 'category',
        values: 'amount',
      },
    };
    const data = [
      { category: 'X', amount: 10 },
      { category: 'Y', amount: 20 },
    ];
    const result = buildPieChartConfig(plot, data);

    expect(result.labels).toEqual(['X (33.3%)', 'Y (66.7%)']);
    expect(result.datasets[0].data).toEqual([10, 20]);
  });

  it('should calculate percentages correctly', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: 'val',
      },
    };
    const data = [
      { cat: 'A', val: 25 },
      { cat: 'B', val: 25 },
      { cat: 'C', val: 50 },
    ];
    const result = buildPieChartConfig(plot, data);

    expect(result.labels).toEqual(['A (25.0%)', 'B (25.0%)', 'C (50.0%)']);
    expect(result.datasets[0].data).toEqual([25, 25, 50]);
  });

  it('should aggregate data by category', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: 'val',
      },
    };
    const data = [
      { cat: 'A', val: 10 },
      { cat: 'B', val: 20 },
      { cat: 'A', val: 15 },
      { cat: 'B', val: 5 },
    ];
    const result = buildPieChartConfig(plot, data);

    expect(result.datasets[0].data).toEqual([25, 25]);
    expect(result.labels).toEqual(['A (50.0%)', 'B (50.0%)']);
  });

  it('should use plot.name if title is not set', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: 'val',
      },
      name: 'PlotName',
    };
    const data = [{ cat: 'A', val: 1 }];
    const result = buildPieChartConfig(plot, data);
    expect(result.title).toBe('PlotName');
  });

  it('should use default title if not set', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: 'val',
      },
    };
    const data = [{ cat: 'A', val: 1 }];
    const result = buildPieChartConfig(plot, data);
    expect(result.title).toBe('Pie Chart');
  });

  it('should handle multiple value fields', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: ['val1', 'val2'],
      },
    };
    const data = [
      { cat: 'A', val1: 10, val2: 5 },
      { cat: 'B', val1: 20, val2: 10 },
    ];
    const result = buildPieChartConfig(plot, data);

    expect(result.datasets.length).toBe(2);
    expect(result.datasets[0].label).toBe('val1');
    expect(result.datasets[0].data).toEqual([10, 20]);
    expect(result.datasets[1].label).toBe('val2');
    expect(result.datasets[1].data).toEqual([5, 10]);
  });

  it('should assign colors from DEFAULT_COLORS to segments', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: 'val',
      },
    };
    const data = [
      { cat: 'A', val: 10 },
      { cat: 'B', val: 20 },
      { cat: 'C', val: 30 },
    ];
    const result = buildPieChartConfig(plot, data);

    expect(result.datasets[0].backgroundColor[0]).toBe(
      'rgba(54, 162, 235, 0.7)'
    );
    expect(result.datasets[0].backgroundColor[1]).toBe(
      'rgba(255, 99, 132, 0.7)'
    );
    expect(result.datasets[0].backgroundColor[2]).toBe(
      'rgba(255, 206, 86, 0.7)'
    );
    expect(result.datasets[0].borderColor[0]).toBe('rgba(54, 162, 235, 1)');
    expect(result.datasets[0].borderColor[1]).toBe('rgba(255, 99, 132, 1)');
    expect(result.datasets[0].borderColor[2]).toBe('rgba(255, 206, 86, 1)');
  });

  it('should handle zero values in percentage calculation', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: 'val',
      },
    };
    const data = [
      { cat: 'A', val: 0 },
      { cat: 'B', val: 100 },
    ];
    const result = buildPieChartConfig(plot, data);

    expect(result.labels).toEqual(['A (0.0%)', 'B (100.0%)']);
  });

  it('should handle empty data array', () => {
    const plot = {
      configuration: {
        legend: 'cat',
        values: 'val',
      },
    };
    const data: Record<string, unknown>[] = [];
    const result = buildPieChartConfig(plot, data);

    expect(result.labels).toEqual([]);
    expect(result.datasets[0].data).toEqual([]);
  });
});
