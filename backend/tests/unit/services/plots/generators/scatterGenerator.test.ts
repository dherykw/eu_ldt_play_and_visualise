// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it, vi } from 'vitest';
import buildScatterPlotConfig from '../../../../../src/services/plots/generators/scatterGenerator';

vi.mock('../../../../../src/services/plots/generators/shared', () => ({
  DEFAULT_COLORS: [
    'rgba(54, 162, 235, 0.7)',
    'rgba(255, 99, 132, 0.7)',
    'rgba(255, 206, 86, 0.7)',
    'rgba(75, 192, 192, 0.7)',
    'rgba(153, 102, 255, 0.7)',
    'rgba(255, 159, 64, 0.7)',
  ],
}));

describe('buildScatterPlotConfig', () => {
  it('should throw error if xAxis field is missing', () => {
    const plot = { configuration: { yAxis: 'y' } };
    expect(() => buildScatterPlotConfig(plot, [{ y: 1 }])).toThrow(
      'Both xAxis and yAxis fields are required for scatter plot'
    );
  });

  it('should throw error if yAxis field is missing', () => {
    const plot = { configuration: { xAxis: 'x' } };
    expect(() => buildScatterPlotConfig(plot, [{ x: 1 }])).toThrow(
      'Both xAxis and yAxis fields are required for scatter plot'
    );
  });

  it('should throw error if data is empty', () => {
    const plot = { configuration: { xAxis: 'x', yAxis: 'y' } };
    expect(() => buildScatterPlotConfig(plot, [])).toThrow(
      'No data available for scatter plot'
    );
  });

  it('should generate basic scatter plot config', () => {
    const plot = {
      configuration: {
        xAxis: 'xVal',
        yAxis: 'yVal',
        title: 'Test Scatter',
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
      },
      name: 'PlotName',
    };
    const data = [
      { xVal: 1, yVal: 2 },
      { xVal: 3, yVal: 4 },
      { xVal: 5, yVal: 6 },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.type).toBe('scatter');
    expect(result.title).toBe('Test Scatter');
    expect(result.labels).toEqual([]);
    expect(result.datasets.length).toBe(1);
    expect(result.datasets[0].label).toBe('Data Points');
    expect(result.datasets[0].data).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4 },
      { x: 5, y: 6 },
    ]);
    expect(result.xAxisTitle).toBe('X Axis');
    expect(result.yAxisTitle).toBe('Y Axis');
  });

  it('should use default title if not set', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
      },
    };
    const data = [{ x: 1, y: 2 }];
    const result = buildScatterPlotConfig(plot, data);
    expect(result.title).toBe('y vs x');
  });

  it('should use plot.name if title is not set', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
      },
      name: 'PlotName',
    };
    const data = [{ x: 1, y: 2 }];
    const result = buildScatterPlotConfig(plot, data);
    expect(result.title).toBe('PlotName');
  });

  it('should use axis names as default titles', () => {
    const plot = {
      configuration: {
        xAxis: 'customX',
        yAxis: 'customY',
      },
    };
    const data = [{ customX: 1, customY: 2 }];
    const result = buildScatterPlotConfig(plot, data);
    expect(result.xAxisTitle).toBe('customX');
    expect(result.yAxisTitle).toBe('customY');
  });

  it('should group data by colorBy column', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'category',
      },
    };
    const data = [
      { x: 1, y: 2, category: 'A' },
      { x: 3, y: 4, category: 'B' },
      { x: 5, y: 6, category: 'A' },
      { x: 7, y: 8, category: 'B' },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets.length).toBe(2);
    expect(result.datasets[0].label).toBe('A');
    expect(result.datasets[0].data).toEqual([
      { x: 1, y: 2 },
      { x: 5, y: 6 },
    ]);
    expect(result.datasets[1].label).toBe('B');
    expect(result.datasets[1].data).toEqual([
      { x: 3, y: 4 },
      { x: 7, y: 8 },
    ]);
  });

  it('should apply different colors to each category', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'cat',
      },
    };
    const data = [
      { x: 1, y: 2, cat: 'A' },
      { x: 3, y: 4, cat: 'B' },
      { x: 5, y: 6, cat: 'C' },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.7)');
    expect(result.datasets[0].borderColor).toBe('rgba(54, 162, 235, 1)');
    expect(result.datasets[1].backgroundColor).toBe('rgba(255, 99, 132, 0.7)');
    expect(result.datasets[1].borderColor).toBe('rgba(255, 99, 132, 1)');
    expect(result.datasets[2].backgroundColor).toBe('rgba(255, 206, 86, 0.7)');
    expect(result.datasets[2].borderColor).toBe('rgba(255, 206, 86, 1)');
  });

  it('should use default point size when sizeBy is not set', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
      },
    };
    const data = [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets[0].pointRadius).toBe(5);
    expect(result.datasets[0].pointHoverRadius).toBe(7);
  });

  it('should apply variable point sizes when sizeBy is set', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
        sizeBy: 'size',
      },
    };
    const data = [
      { x: 1, y: 2, size: 8 },
      { x: 3, y: 4, size: 12 },
      { x: 5, y: 6, size: 20 },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(Array.isArray(result.datasets[0].pointRadius)).toBe(true);
    expect(result.datasets[0].pointRadius).toEqual([8, 12, 15]);
    expect(result.datasets[0].pointHoverRadius).toEqual([10, 14, 17]);
  });

  it('should clamp point sizes between 3 and 15', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
        sizeBy: 'size',
      },
    };
    const data = [
      { x: 1, y: 2, size: 1 },
      { x: 3, y: 4, size: 100 },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets[0].pointRadius).toEqual([3, 15]);
  });

  it('should handle invalid size values', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
        sizeBy: 'size',
      },
    };
    const data = [
      { x: 1, y: 2, size: 'invalid' },
      { x: 3, y: 4, size: null },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets[0].pointRadius).toEqual([5, 3]);
  });

  it('should filter out invalid x or y values', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
      },
    };
    const data = [
      { x: 1, y: 2 },
      { x: 'invalid', y: 4 },
      { x: 5, y: undefined },
      { x: 7, y: 8 },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets[0].data).toEqual([
      { x: 1, y: 2 },
      { x: 7, y: 8 },
    ]);
  });

  it('should apply sizeBy with colorBy together', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'cat',
        sizeBy: 'size',
      },
    };
    const data = [
      { x: 1, y: 2, cat: 'A', size: 8 },
      { x: 3, y: 4, cat: 'B', size: 10 },
      { x: 5, y: 6, cat: 'A', size: 12 },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets.length).toBe(2);
    expect(result.datasets[0].label).toBe('A');
    expect(Array.isArray(result.datasets[0].pointRadius)).toBe(true);
    expect(result.datasets[0].pointRadius).toEqual([8, 12]);
    expect(result.datasets[1].label).toBe('B');
    expect(result.datasets[1].pointRadius).toEqual([10]);
  });

  it('should handle empty categories in colorBy', () => {
    const plot = {
      configuration: {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'cat',
      },
    };
    const data = [
      { x: 1, y: 2, cat: '' },
      { x: 3, y: 4, cat: '' },
    ];
    const result = buildScatterPlotConfig(plot, data);

    expect(result.datasets.length).toBe(1);
    expect(result.datasets[0].label).toBe('');
    expect(result.datasets[0].data.length).toBe(2);
  });
});
