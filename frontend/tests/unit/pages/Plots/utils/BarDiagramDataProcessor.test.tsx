// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import getBarDiagramData from '../../../../../src/pages/Plots/utils/barDiagram/BarDiagramDataProcessor';
import { DataItem, DEFAULT_COLORS } from '../../../../../src/pages/Plots/utils/shared';
import formatString from '../../../../../src/utils/formatString';

// Mock formatString utility
jest.mock('../../../../../src/utils/formatString', () => ({
  __esModule: true,
  default: jest.fn((str: string) => str),
}));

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

const mockedFormatString = formatString as jest.MockedFunction<typeof formatString>;

describe('getBarDiagramData', () => {
  const mockData: DataItem[] = [
    { category: 'A', value1: 10, value2: 20 },
    { category: 'B', value1: 15, value2: 25 },
    { category: 'C', value1: 30, value2: 35 },
  ];

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('handles empty or invalid config returning empty data with default axis labels', () => {
    const config = {} as unknown as ConfigurationModel;
    const result = getBarDiagramData(config, []);

    expect(result.type).toBe('bar');
    expect(result.datasets).toEqual([]);
    expect(result.labels).toEqual([]);
    expect(result.xAxisTitle).toBe('Categories');
    expect(result.yAxisTitle).toBe('Values');
    expect(result.indexAxis).toBe('x');
  });

  it('returns correct structure with provided title and axis labels', () => {
    const config = {
      title: 'My Bar Chart',
      categories: 'category',
      values: 'value1',
      xAxisTitle: 'Categories X',
      yAxisTitle: 'Values Y',
      barStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, mockData);

    expect(result.title).toBe('My Bar Chart');
    expect(result.xAxisTitle).toBe('Categories X');
    expect(result.yAxisTitle).toBe('Values Y');
    expect(result.indexAxis).toBe('x');
    expect(result.labels).toEqual(['A', 'B', 'C']);
    expect(result.datasets[0].data).toEqual([10, 15, 30]);
  });

  it('correctly flips axis titles and indexAxis for horizontal bar style', () => {
    const config = {
      categories: 'category',
      values: 'value1',
      xAxisTitle: 'X Axis',
      yAxisTitle: 'Y Axis',
      barStyle: 'HORIZONTAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, mockData);

    expect(result.indexAxis).toBe('y');
    expect(result.xAxisTitle).toBe('Y Axis');
    expect(result.yAxisTitle).toBe('X Axis');
    expect(result.labels).toEqual(['A', 'B', 'C']);
    expect(result.datasets[0].data).toEqual([10, 15, 30]);
  });

  it('applies per-bar colors when single value column provided', () => {
    const config = {
      categories: 'category',
      values: 'value1',
      barStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, mockData);
    const colors = result.datasets[0].backgroundColor as string[];

    expect(colors).toHaveLength(mockData.length);
    expect(colors[0]).toBe(DEFAULT_COLORS[0]);
    expect(colors[1]).toBe(DEFAULT_COLORS[1]);
    expect(colors[2]).toBe(DEFAULT_COLORS[2]);
  });

  it('applies single color per series when multiple value columns provided', () => {
    const config = {
      categories: 'category',
      values: ['value1', 'value2'],
      barStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, mockData);

    expect(typeof result.datasets[0].backgroundColor).toBe('string');
    expect(typeof result.datasets[1].backgroundColor).toBe('string');
    expect(result.datasets[0].backgroundColor).toBe(DEFAULT_COLORS[0]);
    expect(result.datasets[1].backgroundColor).toBe(DEFAULT_COLORS[1]);
  });

  it('calls formatString for each value key and uses formatted names', () => {
    mockedFormatString.mockImplementation((str) => `Formatted ${str}`);

    const config = {
      categories: 'category',
      values: ['value1', 'value2'],
      barStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, mockData);

    expect(mockedFormatString).toHaveBeenCalledTimes(2);
    expect(result.datasets[0].label).toBe('Formatted value1');
    expect(result.datasets[1].label).toBe('Formatted value2');
  });

  it('handles empty data array gracefully', () => {
    const config = {
      categories: 'category',
      values: 'value1',
      barStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, []);

    expect(result.datasets).toHaveLength(0);
    expect(result.labels).toEqual([]);
  });

  it('cycles colors correctly for many bars in single value column', () => {
    const largeData: DataItem[] = Array.from({ length: 15 }, (_, i) => ({
      category: `Cat${i}`,
      value1: i * 10,
    }));

    const config = {
      categories: 'category',
      values: 'value1',
      barStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, largeData);

    const colors = result.datasets[0].backgroundColor as string[];
    expect(colors).toHaveLength(15);
    expect(colors[0]).toBe(colors[DEFAULT_COLORS.length]);
    expect(colors[1]).toBe(colors[DEFAULT_COLORS.length + 1]);
  });

  it('cycles colors correctly for many series', () => {
    const values = Array.from({ length: 15 }, (_, i) => `value${i}`);

    const config = {
      categories: 'category',
      values,
      barStyle: 'VERTICAL',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, mockData);

    expect(result.datasets).toHaveLength(15);
    expect(result.datasets[0].backgroundColor).toBe(
      result.datasets[DEFAULT_COLORS.length].backgroundColor,
    );
  });

  it('defaults bar style to vertical when not specified', () => {
    const config = {
      categories: 'category',
      values: 'value1',
    } as unknown as ConfigurationModel;

    const result = getBarDiagramData(config, mockData);

    expect(result.indexAxis).toBe('x');
    expect(result.labels).toEqual(['A', 'B', 'C']);
  });
});
