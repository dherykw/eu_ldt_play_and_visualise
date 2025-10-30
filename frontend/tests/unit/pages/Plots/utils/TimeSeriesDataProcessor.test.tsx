// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import { DataItem, DEFAULT_COLORS } from '../../../../../src/pages/Plots/utils/shared';
import getTimeSeriesPlotData from '../../../../../src/pages/Plots/utils/timeSeries/TimeSeriesDataProcessor';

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

describe('getTimeSeriesPlotData', () => {
  const mockData: DataItem[] = [
    { date: '2023-01-01', temperature: 20, humidity: 65 },
    { date: '2023-01-02', temperature: 22, humidity: 70 },
    { date: '2023-01-03', temperature: 19, humidity: 60 },
    { date: '2023-01-04', temperature: 21, humidity: 68 },
    { date: '2023-01-05', temperature: 23, humidity: 72 },
  ];

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Basic functionality', () => {
    it('returns correct structure with title and axis labels', () => {
      const configuration = {
        title: 'Temperature Over Time',
        categories: 'date',
        values: 'temperature',
        xAxisTitle: 'Date',
        yAxisTitle: 'Temperature (°C)',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.title).toBe('Temperature Over Time');
      expect(result.xAxisTitle).toBe('Date');
      expect(result.yAxisTitle).toBe('Temperature (°C)');
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('generates default title when not provided', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.title).toBe('Time Series: temperature over date');
    });

    it('returns empty data when data array is empty', () => {
      const configuration = {
        title: 'Empty Time Series',
        categories: 'date',
        values: 'temperature',
        xAxisTitle: 'Date',
        yAxisTitle: 'Temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, []);

      expect(result.data).toEqual([]);
      expect(result.title).toBe('Empty Time Series');
    });

    it('returns empty data when categories is not provided', () => {
      const configuration = {
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data).toEqual([]);
    });

    it('returns empty data when values is not provided', () => {
      const configuration = {
        categories: 'date',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data).toEqual([]);
    });

    it('uses default title when categories and values provided but no title', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.title).toBe('Time Series: temperature over date');
    });
  });

  describe('Single value series', () => {
    it('creates single series when single value provided', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('temperature');
    });

    it('sets correct type and mode for line chart', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data[0].type).toBe('scatter');
      expect(result.data[0].mode).toBe('lines');
    });

    it('extracts correct y values', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data[0].y).toEqual([20, 22, 19, 21, 23]);
    });

    it('applies default color', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data[0].line?.color).toBe(DEFAULT_COLORS[0]);
      expect(result.data[0].marker?.color).toBe(DEFAULT_COLORS[0]);
    });

    it('sets line and marker properties', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data[0].line?.width).toBe(2);
      expect(result.data[0].marker?.size).toBe(6);
    });
  });

  describe('Multiple value series', () => {
    it('creates multiple series when multiple values provided', () => {
      const configuration = {
        categories: 'date',
        values: ['temperature', 'humidity'],
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('temperature');
      expect(result.data[1].name).toBe('humidity');
    });

    it('extracts correct y values for each series', () => {
      const configuration = {
        categories: 'date',
        values: ['temperature', 'humidity'],
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data[0].y).toEqual([20, 22, 19, 21, 23]);
      expect(result.data[1].y).toEqual([65, 70, 60, 68, 72]);
    });

    it('assigns different colors to each series', () => {
      const configuration = {
        categories: 'date',
        values: ['temperature', 'humidity'],
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data[0].line?.color).toBe(DEFAULT_COLORS[0]);
      expect(result.data[1].line?.color).toBe(DEFAULT_COLORS[1]);
    });

    it('shares same x-axis values across all series', () => {
      const configuration = {
        categories: 'date',
        values: ['temperature', 'humidity'],
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      expect(result.data[0].x).toEqual(result.data[1].x);
    });

    it('cycles through colors when more series than colors', () => {
      const manyValues: DataItem[] = [
        { date: '2023-01-01', v1: 1, v2: 2, v3: 3, v4: 4, v5: 5, v6: 6 },
      ];

      const configuration = {
        categories: 'date',
        values: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6'],
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, manyValues);

      expect(result.data).toHaveLength(6);
      expect(result.data[0].line?.color).toBe(DEFAULT_COLORS[0]);
      expect(result.data[DEFAULT_COLORS.length].line?.color).toBe(DEFAULT_COLORS[0]);
    });
  });

  describe('Date parsing', () => {
    it('converts valid date strings to Date objects', () => {
      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      result.data[0].x.forEach((x) => {
        expect(x instanceof Date).toBe(true);
      });
    });

    it('keeps non-date strings as strings', () => {
      const nonDateData: DataItem[] = [
        { category: 'Q1', value: 100 },
        { category: 'Q2', value: 150 },
        { category: 'Q3', value: 120 },
      ];

      const configuration = {
        categories: 'category',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, nonDateData);

      result.data[0].x.forEach((x) => {
        expect(typeof x).toBe('string');
      });
    });

    it('handles numeric categories by converting to strings', () => {
      const numericData: DataItem[] = [
        { year: 2020, value: 100 },
        { year: 2021, value: 150 },
        { year: 2022, value: 120 },
      ];

      const configuration = {
        categories: 'year',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, numericData);

      expect(result.data[0].x).toHaveLength(3);
    });

    it('handles mixed valid and invalid dates', () => {
      const mixedData: DataItem[] = [
        { date: '2023-01-01', value: 100 },
        { date: 'invalid-date', value: 150 },
        { date: '2023-01-03', value: 120 },
      ];

      const configuration = {
        categories: 'date',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mixedData);

      expect(result.data[0].x).toHaveLength(3);
      expect(result.data[0].x[0] instanceof Date).toBe(true);
      expect(typeof result.data[0].x[1]).toBe('string');
      expect(result.data[0].x[2] instanceof Date).toBe(true);
    });
  });

  describe('Edge cases', () => {
    it('handles single data point', () => {
      const singlePoint: DataItem[] = [{ date: '2023-01-01', temperature: 20 }];

      const configuration = {
        categories: 'date',
        values: 'temperature',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, singlePoint);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].x).toHaveLength(1);
      expect(result.data[0].y).toEqual([20]);
    });

    it('handles string y values', () => {
      const stringData: DataItem[] = [
        { date: '2023-01-01', value: '100' },
        { date: '2023-01-02', value: '200' },
      ];

      const configuration = {
        categories: 'date',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, stringData);

      expect(result.data[0].y).toEqual(['100', '200']);
    });

    it('handles empty string dates', () => {
      const emptyDateData: DataItem[] = [
        { date: '', value: 100 },
        { date: '2023-01-02', value: 150 },
      ];

      const configuration = {
        categories: 'date',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, emptyDateData);

      expect(result.data[0].x).toHaveLength(2);
    });
  });

  describe('Series styling', () => {
    it('applies consistent styling to all series', () => {
      const configuration = {
        categories: 'date',
        values: ['temperature', 'humidity'],
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      result.data.forEach((series) => {
        expect(series.type).toBe('scatter');
        expect(series.mode).toBe('lines');
        expect(series.line?.width).toBe(2);
        expect(series.marker?.size).toBe(6);
      });
    });

    it('matches line and marker colors for each series', () => {
      const configuration = {
        categories: 'date',
        values: ['temperature', 'humidity'],
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, mockData);

      result.data.forEach((series) => {
        expect(series.line?.color).toBe(series.marker?.color);
      });
    });
  });
});
