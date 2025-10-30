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

  describe('Basic functionality', () => {
    it('returns correct structure with title and axis labels', () => {
      const configuration = {
        title: 'Test Bar Chart',
        categories: 'category',
        values: 'value1',
        xAxisTitle: 'Categories',
        yAxisTitle: 'Values',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.title).toBe('Test Bar Chart');
      expect(result.xAxisTitle).toBe('Categories');
      expect(result.yAxisTitle).toBe('Values');
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('returns empty strings for missing title and axis labels', () => {
      const configuration = {
        categories: 'category',
        values: 'value1',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.title).toBe('');
      expect(result.xAxisTitle).toBe('');
      expect(result.yAxisTitle).toBe('');
    });
  });

  describe('Vertical bar charts', () => {
    it('creates vertical bar chart with single value column', () => {
      const configuration = {
        title: 'Vertical Bar',
        categories: 'category',
        values: 'value1',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].type).toBe('bar');
      expect(result.data[0].orientation).toBe('v');
      expect(result.data[0].x).toEqual(['A', 'B', 'C']);
      expect(result.data[0].y).toEqual([10, 15, 30]);
    });

    it('creates vertical bar chart with multiple value columns', () => {
      const configuration = {
        title: 'Multiple Values',
        categories: 'category',
        values: ['value1', 'value2'],
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].x).toEqual(['A', 'B', 'C']);
      expect(result.data[0].y).toEqual([10, 15, 30]);
      expect(result.data[0].orientation).toBe('v');

      expect(result.data[1].x).toEqual(['A', 'B', 'C']);
      expect(result.data[1].y).toEqual([20, 25, 35]);
      expect(result.data[1].orientation).toBe('v');
    });

    it('applies different colors for single value column bars', () => {
      const configuration = {
        categories: 'category',
        values: 'value1',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(Array.isArray(result.data[0].marker.color)).toBe(true);
      const colors = result.data[0].marker.color as string[];
      expect(colors).toHaveLength(3);
      expect(colors[0]).toBe(DEFAULT_COLORS[0]);
      expect(colors[1]).toBe(DEFAULT_COLORS[1]);
      expect(colors[2]).toBe(DEFAULT_COLORS[2]);
    });

    it('applies single color for multiple value columns', () => {
      const configuration = {
        categories: 'category',
        values: ['value1', 'value2'],
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(typeof result.data[0].marker.color).toBe('string');
      expect(result.data[0].marker.color).toBe(DEFAULT_COLORS[0]);
      expect(typeof result.data[1].marker.color).toBe('string');
      expect(result.data[1].marker.color).toBe(DEFAULT_COLORS[1]);
    });
  });

  describe('Horizontal bar charts', () => {
    it('creates horizontal bar chart with single value column', () => {
      const configuration = {
        title: 'Horizontal Bar',
        categories: 'category',
        values: 'value1',
        barStyle: 'HORIZONTAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].type).toBe('bar');
      expect(result.data[0].orientation).toBe('h');
      // For horizontal, x and y are swapped
      expect(result.data[0].x).toEqual([10, 15, 30]);
      expect(result.data[0].y).toEqual(['A', 'B', 'C']);
    });

    it('creates horizontal bar chart with multiple value columns', () => {
      const configuration = {
        title: 'Multiple Values Horizontal',
        categories: 'category',
        values: ['value1', 'value2'],
        barStyle: 'HORIZONTAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].x).toEqual([10, 15, 30]);
      expect(result.data[0].y).toEqual(['A', 'B', 'C']);
      expect(result.data[0].orientation).toBe('h');
      expect(result.data[1].x).toEqual([20, 25, 35]);
      expect(result.data[1].y).toEqual(['A', 'B', 'C']);
      expect(result.data[1].orientation).toBe('h');
    });
  });

  describe('Series naming', () => {
    it('calls formatString for each value key', () => {
      const configuration = {
        categories: 'category',
        values: ['value1', 'value2'],
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      getBarDiagramData(configuration, mockData);

      expect(mockedFormatString).toHaveBeenCalledWith('value1');
      expect(mockedFormatString).toHaveBeenCalledWith('value2');
      expect(mockedFormatString).toHaveBeenCalledTimes(2);
    });

    it('sets series name from formatted value key', () => {
      mockedFormatString.mockImplementation((str) => `Formatted ${str}`);

      const configuration = {
        categories: 'category',
        values: ['value1', 'value2'],
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data[0].name).toBe('Formatted value1');
      expect(result.data[1].name).toBe('Formatted value2');
    });
  });

  describe('Data extraction', () => {
    it('correctly extracts categories from data', () => {
      const configuration = {
        categories: 'category',
        values: 'value1',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data[0].x).toEqual(['A', 'B', 'C']);
    });

    it('correctly extracts values from data', () => {
      const configuration = {
        categories: 'category',
        values: 'value1',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data[0].y).toEqual([10, 15, 30]);
    });

    it('handles empty data array', () => {
      const configuration = {
        categories: 'category',
        values: 'value1',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, []);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].x).toEqual([]);
      expect(result.data[0].y).toEqual([]);
    });
  });

  describe('Color cycling', () => {
    it('cycles through colors for many bars in single series', () => {
      const largeData: DataItem[] = Array.from({ length: 15 }, (_, i) => ({
        category: `Cat${i}`,
        value1: i * 10,
      }));

      const configuration = {
        categories: 'category',
        values: 'value1',
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, largeData);

      const colors = result.data[0].marker.color as string[];
      expect(colors).toHaveLength(15);
      // Check that colors repeat after DEFAULT_COLORS length
      expect(colors[0]).toBe(colors[DEFAULT_COLORS.length]);
      expect(colors[1]).toBe(colors[DEFAULT_COLORS.length + 1]);
    });

    it('cycles through colors for many series', () => {
      const values = Array.from({ length: 15 }, (_, i) => `value${i}`);

      const configuration = {
        categories: 'category',
        values,
        barStyle: 'VERTICAL',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data).toHaveLength(15);
      // Check that colors repeat after DEFAULT_COLORS length
      expect(result.data[0].marker.color).toBe(result.data[DEFAULT_COLORS.length].marker.color);
    });
  });

  describe('Default bar style', () => {
    it('defaults to vertical when barStyle is not specified', () => {
      const configuration = {
        categories: 'category',
        values: 'value1',
      } as unknown as ConfigurationModel;

      const result = getBarDiagramData(configuration, mockData);

      expect(result.data[0].orientation).toBe('v');
      expect(result.data[0].x).toEqual(['A', 'B', 'C']);
      expect(result.data[0].y).toEqual([10, 15, 30]);
    });
  });
});
