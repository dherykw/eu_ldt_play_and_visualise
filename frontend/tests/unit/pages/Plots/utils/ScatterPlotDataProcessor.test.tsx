// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import getScatterPlotData from '../../../../../src/pages/Plots/utils/scatterPlot/ScatterPlotDataProcessor';
import { DataItem, DEFAULT_COLORS } from '../../../../../src/pages/Plots/utils/shared';

describe('getScatterPlotData', () => {
  const mockData: DataItem[] = [
    { x: 10, y: 20, category: 'A', size: 5 },
    { x: 15, y: 25, category: 'A', size: 8 },
    { x: 20, y: 30, category: 'B', size: 12 },
    { x: 25, y: 35, category: 'B', size: 15 },
    { x: 30, y: 40, category: 'C', size: 10 },
  ];

  it('returns correct structure with given title and axis labels', () => {
    const configuration = {
      title: 'Energy vs Cost',
      xAxis: 'x',
      yAxis: 'y',
      xAxisTitle: 'Energy (kWh)',
      yAxisTitle: 'Cost ($)',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, mockData);

    expect(result.type).toBe('scatter');
    expect(result.title).toBe('Energy vs Cost');
    expect(result.xAxisTitle).toBe('Energy (kWh)');
    expect(result.yAxisTitle).toBe('Cost ($)');
    expect(Array.isArray(result.datasets)).toBe(true);
  });

  it('generates default title when no title provided', () => {
    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, mockData);

    expect(result.title).toBe('y vs x');
  });

  it('returns empty datasets when data array is empty', () => {
    const configuration = {
      title: 'Empty Scatter',
      xAxis: 'x',
      yAxis: 'y',
      xAxisTitle: 'X',
      yAxisTitle: 'Y',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, []);

    expect(result.datasets).toEqual([]);
    expect(result.title).toBe('Empty Scatter');
  });

  it('returns empty datasets if xAxis or yAxis is missing', () => {
    const configMissingX = {
      yAxis: 'y',
    } as unknown as ConfigurationModel;
    const configMissingY = {
      xAxis: 'x',
    } as unknown as ConfigurationModel;

    const resX = getScatterPlotData(configMissingX, mockData);
    const resY = getScatterPlotData(configMissingY, mockData);

    expect(resX.datasets).toEqual([]);
    expect(resY.datasets).toEqual([]);
  });

  it('creates single dataset without color grouping', () => {
    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, mockData);

    expect(result.datasets).toHaveLength(1);
    expect(result.datasets[0].label).toBe(''); // label is empty string now
    expect(result.datasets[0].data).toEqual([
      { x: 10, y: 20 },
      { x: 15, y: 25 },
      { x: 20, y: 30 },
      { x: 25, y: 35 },
      { x: 30, y: 40 },
    ]);
    expect(result.datasets[0].backgroundColor).toBe(DEFAULT_COLORS[0]);
    expect(result.datasets[0].borderColor).toBe(DEFAULT_COLORS[0].replace('0.7', '1'));
    expect(result.datasets[0].pointRadius).toBe(5);
    expect(result.datasets[0].pointHoverRadius).toBe(7);
  });

  it('creates multiple datasets with color grouping', () => {
    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
      colorBy: 'category',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, mockData);

    expect(result.datasets).toHaveLength(3);
    expect(result.datasets[0].label).toBe('A');
    expect(result.datasets[1].label).toBe('B');
    expect(result.datasets[2].label).toBe('C');

    expect(result.datasets[0].data).toEqual([
      { x: 10, y: 20 },
      { x: 15, y: 25 },
    ]);
    expect(result.datasets[1].data).toEqual([
      { x: 20, y: 30 },
      { x: 25, y: 35 },
    ]);
    expect(result.datasets[2].data).toEqual([{ x: 30, y: 40 }]);

    expect(result.datasets[0].backgroundColor).toBe(DEFAULT_COLORS[0]);
    expect(result.datasets[1].backgroundColor).toBe(DEFAULT_COLORS[1]);
    expect(result.datasets[2].backgroundColor).toBe(DEFAULT_COLORS[2]);
  });

  it('cycles colors correctly if groups exceed default colors', () => {
    const manyGroups: DataItem[] = Array.from({ length: 10 }, (_, i) => ({
      x: i * 10,
      y: i * 20,
      group: `Group${i}`,
    }));

    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
      colorBy: 'group',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, manyGroups);

    expect(result.datasets).toHaveLength(10);
    expect(result.datasets[0].backgroundColor).toBe(DEFAULT_COLORS[0]);
    expect(result.datasets[DEFAULT_COLORS.length].backgroundColor).toBe(DEFAULT_COLORS[0]);
  });

  it('applies size mapping properly when sizeBy specified', () => {
    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
      sizeBy: 'size',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, mockData);

    expect(result.datasets).toHaveLength(1);
    expect(Array.isArray(result.datasets[0].pointRadius)).toBe(true);
    expect(Array.isArray(result.datasets[0].pointHoverRadius)).toBe(true);
    expect((result.datasets[0].pointRadius as number[]).length).toBe(mockData.length);
  });

  it('clamps point sizes between 3 and 15', () => {
    const sizeData: DataItem[] = [
      { x: 1, y: 10, size: 1 },
      { x: 2, y: 20, size: 10 },
      { x: 3, y: 30, size: 30 },
    ];

    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
      sizeBy: 'size',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, sizeData);

    const sizes = result.datasets[0].pointRadius as number[];
    expect(sizes[0]).toBe(3);
    expect(sizes[1]).toBe(10);
    expect(sizes[2]).toBe(15);
  });

  it('handles invalid size values by applying default size', () => {
    const invalidSizeData = [
      { x: 1, y: 10, size: 'invalid' },
      { x: 2, y: 20, size: null },
    ] as unknown as DataItem[];

    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
      sizeBy: 'size',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, invalidSizeData);

    const sizes = result.datasets[0].pointRadius as number[];
    expect(sizes).toEqual([5, 3]);
  });

  it('applies size mapping per color group if both colorBy and sizeBy are specified', () => {
    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
      colorBy: 'category',
      sizeBy: 'size',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, mockData);

    expect(result.datasets).toHaveLength(3);
    result.datasets.forEach((dataset) => {
      expect(Array.isArray(dataset.pointRadius)).toBe(true);
      expect(Array.isArray(dataset.pointHoverRadius)).toBe(true);
    });
  });

  it('filters out points with invalid numeric x or y values', () => {
    const invalidPoints: DataItem[] = [
      { x: 'not-a-number', y: 10 },
      { x: 1, y: 'NaN' },
      { x: 2, y: 20 },
    ];

    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, invalidPoints);

    expect(result.datasets[0].data).toEqual([{ x: 2, y: 20 }]);
  });

  it('handles empty labels array as per interface', () => {
    const configuration = {
      xAxis: 'x',
      yAxis: 'y',
    } as unknown as ConfigurationModel;

    const result = getScatterPlotData(configuration, mockData);

    expect(result.labels).toEqual([]);
  });
});
