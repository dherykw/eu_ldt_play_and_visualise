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

  describe('Basic functionality', () => {
    it('returns correct structure with title and axis labels', () => {
      const configuration = {
        title: 'Energy vs Cost',
        xAxis: 'x',
        yAxis: 'y',
        xAxisTitle: 'Energy (kWh)',
        yAxisTitle: 'Cost ($)',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.title).toBe('Energy vs Cost');
      expect(result.xAxisTitle).toBe('Energy (kWh)');
      expect(result.yAxisTitle).toBe('Cost ($)');
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('generates default title when not provided', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.title).toBe('y vs x');
    });

    it('returns empty data when data array is empty', () => {
      const configuration = {
        title: 'Empty Scatter',
        xAxis: 'x',
        yAxis: 'y',
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, []);

      expect(result.data).toEqual([]);
      expect(result.title).toBe('Empty Scatter');
    });

    it('returns empty data when xAxis is not provided', () => {
      const configuration = {
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data).toEqual([]);
    });

    it('returns empty data when yAxis is not provided', () => {
      const configuration = {
        xAxis: 'x',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data).toEqual([]);
    });

    it('uses default title when both axes provided but no title', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.title).toBe('y vs x');
    });
  });

  describe('Basic scatter plot without grouping', () => {
    it('creates single series when no colorBy specified', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('Data Points');
    });

    it('extracts correct x and y values', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data[0].x).toEqual([10, 15, 20, 25, 30]);
      expect(result.data[0].y).toEqual([20, 25, 30, 35, 40]);
    });

    it('sets correct type and mode', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data[0].type).toBe('scatter');
      expect(result.data[0].mode).toBe('markers');
    });

    it('applies default color and size', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data[0].marker.color).toBe(DEFAULT_COLORS[0]);
      expect(result.data[0].marker.size).toBe(8);
    });
  });

  describe('Scatter plot with color grouping', () => {
    it('creates multiple series when colorBy is specified', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'category',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data).toHaveLength(3);
    });

    it('groups data correctly by color column', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'category',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data[0].name).toBe('A');
      expect(result.data[0].x).toEqual([10, 15]);
      expect(result.data[0].y).toEqual([20, 25]);

      expect(result.data[1].name).toBe('B');
      expect(result.data[1].x).toEqual([20, 25]);
      expect(result.data[1].y).toEqual([30, 35]);

      expect(result.data[2].name).toBe('C');
      expect(result.data[2].x).toEqual([30]);
      expect(result.data[2].y).toEqual([40]);
    });

    it('assigns different colors to each series', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'category',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data[0].marker.color).toBe(DEFAULT_COLORS[0]);
      expect(result.data[1].marker.color).toBe(DEFAULT_COLORS[1]);
      expect(result.data[2].marker.color).toBe(DEFAULT_COLORS[2]);
    });

    it('cycles through colors when more groups than colors', () => {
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

      expect(result.data).toHaveLength(10);
      expect(result.data[0].marker.color).toBe(DEFAULT_COLORS[0]);
      expect(result.data[DEFAULT_COLORS.length].marker.color).toBe(DEFAULT_COLORS[0]);
    });
  });

  describe('Scatter plot with size mapping', () => {
    it('applies size mapping when sizeBy is specified without colorBy', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
        sizeBy: 'size',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      expect(Array.isArray(result.data[0].marker.size)).toBe(true);
      expect((result.data[0].marker.size as number[]).length).toBe(5);
    });

    it('clamps sizes to min 4 and max 20', () => {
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

      const sizes = result.data[0].marker.size as number[];
      expect(sizes[0]).toBe(4);
      expect(sizes[1]).toBe(10);
      expect(sizes[2]).toBe(20);
    });

    it('uses default size when sizeBy value is not numeric', () => {
      const invalidSizeData: DataItem[] = [
        { x: 1, y: 10, size: 'invalid' },
        { x: 2, y: 20, size: 'also-invalid' },
      ];

      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
        sizeBy: 'size',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, invalidSizeData);

      const sizes = result.data[0].marker.size as number[];
      expect(sizes).toEqual([8, 8]);
    });

    it('applies size mapping per series when both colorBy and sizeBy are specified', () => {
      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'category',
        sizeBy: 'size',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.data).toHaveLength(3);
      expect(Array.isArray(result.data[0].marker.size)).toBe(true);
      expect((result.data[0].marker.size as number[]).length).toBe(2);
      expect(Array.isArray(result.data[1].marker.size)).toBe(true);
      expect((result.data[1].marker.size as number[]).length).toBe(2);
      expect(Array.isArray(result.data[2].marker.size)).toBe(true);
      expect((result.data[2].marker.size as number[]).length).toBe(1);
    });
  });

  describe('Combined features', () => {
    it('handles colorBy and sizeBy together correctly', () => {
      const configuration = {
        title: 'Complete Scatter',
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'category',
        sizeBy: 'size',
        xAxisTitle: 'X Values',
        yAxisTitle: 'Y Values',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, mockData);

      expect(result.title).toBe('Complete Scatter');
      expect(result.xAxisTitle).toBe('X Values');
      expect(result.yAxisTitle).toBe('Y Values');
      expect(result.data).toHaveLength(3);
      result.data.forEach((series) => {
        expect(series.type).toBe('scatter');
        expect(series.mode).toBe('markers');
        expect(Array.isArray(series.marker.size)).toBe(true);
      });
    });
  });

  describe('Edge cases', () => {
    it('handles single data point', () => {
      const singlePoint: DataItem[] = [{ x: 10, y: 20 }];

      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, singlePoint);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].x).toEqual([10]);
      expect(result.data[0].y).toEqual([20]);
    });

    it('handles numeric color column values', () => {
      const numericColorData: DataItem[] = [
        { x: 1, y: 10, group: 1 },
        { x: 2, y: 20, group: 2 },
        { x: 3, y: 30, group: 1 },
      ];

      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
        colorBy: 'group',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, numericColorData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('1');
      expect(result.data[1].name).toBe('2');
    });

    it('handles string x and y values', () => {
      const stringData: DataItem[] = [
        { x: 'A', y: '10' },
        { x: 'B', y: '20' },
      ];

      const configuration = {
        xAxis: 'x',
        yAxis: 'y',
      } as unknown as ConfigurationModel;

      const result = getScatterPlotData(configuration, stringData);

      expect(result.data[0].x).toEqual(['A', 'B']);
      expect(result.data[0].y).toEqual(['10', '20']);
    });
  });
});
