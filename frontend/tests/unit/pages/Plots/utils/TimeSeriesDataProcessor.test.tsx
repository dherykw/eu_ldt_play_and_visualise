// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import { DataItem, DEFAULT_COLORS } from '../../../../../src/pages/Plots/utils/shared';
import getTimeSeriesPlotData from '../../../../../src/pages/Plots/utils/timeSeries/TimeSeriesDataProcessor';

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

  it('returns correct structure with title and axis labels', () => {
    const configuration = {
      title: 'Temperature Over Time',
      categories: 'date',
      values: 'temperature',
      xAxisTitle: 'Date',
      yAxisTitle: 'Temperature (°C)',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);

    expect(result.type).toBe('line');
    expect(result.title).toBe('Temperature Over Time');
    expect(result.xAxisTitle).toBe('Date');
    expect(result.yAxisTitle).toBe('Temperature (°C)');
    expect(Array.isArray(result.labels)).toBe(true);
    expect(Array.isArray(result.datasets)).toBe(true);
  });

  it('generates default title when title is not provided', () => {
    const configuration = {
      categories: 'date',
      values: 'temperature',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);

    expect(result.title).toBe('Time Series: temperature over date');
  });

  it('returns empty datasets and labels when data is empty', () => {
    const configuration = {
      title: 'Empty Plot',
      categories: 'date',
      values: 'temperature',
      xAxisTitle: 'Date',
      yAxisTitle: 'Temperature',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, []);

    expect(result.datasets).toEqual([]);
    expect(result.labels).toEqual([]);
    expect(result.title).toBe('Empty Plot');
  });

  it('returns empty dataset and labels if categories is missing', () => {
    const configuration = {
      values: 'temperature',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);

    expect(result.datasets).toEqual([]);
    expect(result.labels).toEqual([]);
  });

  it('returns empty dataset and labels if values is missing', () => {
    const configuration = {
      categories: 'date',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);

    expect(result.datasets).toEqual([]);
    expect(result.labels).toEqual([]);
  });

  it('creates a single dataset when single value string is provided', () => {
    const configuration = {
      categories: 'date',
      values: 'temperature',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);

    expect(result.datasets).toHaveLength(1);
    expect(result.datasets[0].label).toBe('temperature');
    expect(result.datasets[0].data).toEqual([20, 22, 19, 21, 23]);
  });

  it('creates multiple datasets when values is an array', () => {
    const configuration = {
      categories: 'date',
      values: ['temperature', 'humidity'],
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);

    expect(result.datasets).toHaveLength(2);
    expect(result.datasets[0].label).toBe('temperature');
    expect(result.datasets[1].label).toBe('humidity');
    expect(result.datasets[0].data).toEqual([20, 22, 19, 21, 23]);
    expect(result.datasets[1].data).toEqual([65, 70, 60, 68, 72]);
  });

  it('assigns appropriate colors and styles to datasets', () => {
    const configuration = {
      categories: 'date',
      values: ['temperature'],
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);
    const dataset = result.datasets[0];

    expect(dataset.borderColor).toBe(DEFAULT_COLORS[0]);
    expect(dataset.backgroundColor).toBe(DEFAULT_COLORS[0].replace('1)', '0.1)'));
    expect(dataset.borderWidth).toBe(2);
    expect(dataset.fill).toBe(false);
    expect(dataset.tension).toBe(0.4);
    expect(dataset.pointRadius).toBe(2);
    expect(dataset.pointHoverRadius).toBe(4);
  });

  it('parses category labels to Date objects when possible', () => {
    const configuration = {
      categories: 'date',
      values: 'temperature',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, mockData);

    result.labels.forEach((label) => {
      expect(label instanceof Date).toBe(true);
    });
  });

  it('keeps non-date category labels as strings', () => {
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

    result.labels.forEach((label) => {
      expect(typeof label).toBe('string');
    });
  });

  it('handles numeric category labels by converting to strings and date parsing', () => {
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

    expect(result.labels).toHaveLength(3);
  });

  it('manages mixed valid and invalid date labels correctly', () => {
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

    expect(result.labels).toHaveLength(3);
    expect(result.labels[0] instanceof Date).toBe(true);
    expect(typeof result.labels[1]).toBe('string');
    expect(result.labels[2] instanceof Date).toBe(true);
  });

  it('correctly handles a single data point', () => {
    const singlePoint: DataItem[] = [{ date: '2023-01-01', temperature: 20 }];

    const configuration = {
      categories: 'date',
      values: 'temperature',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, singlePoint);

    expect(result.datasets).toHaveLength(1);
    expect(result.labels).toHaveLength(1);
    expect(result.datasets[0].data).toEqual([20]);
  });

  it('handles string numeric y values by converting to numbers', () => {
    const stringData: DataItem[] = [
      { date: '2023-01-01', value: '100' },
      { date: '2023-01-02', value: '200' },
    ];

    const configuration = {
      categories: 'date',
      values: 'value',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, stringData);

    expect(result.datasets[0].data).toEqual([100, 200]);
  });

  it('returns null for non-numeric or undefined y values', () => {
    const invalidData: DataItem[] = [
      { date: '2023-01-01', value: 'abc' },
      { date: '2023-01-02', value: null },
      { date: '2023-01-03', value: undefined },
    ] as unknown as DataItem[];

    const configuration = {
      categories: 'date',
      values: 'value',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, invalidData);

    expect(result.datasets[0].data).toEqual([null, null, null]);
  });

  it('handles empty string dates as strings', () => {
    const emptyDateData: DataItem[] = [
      { date: '', value: 100 },
      { date: '2023-01-02', value: 150 },
    ];

    const configuration = {
      categories: 'date',
      values: 'value',
    } as unknown as ConfigurationModel;

    const result = getTimeSeriesPlotData(configuration, emptyDateData);

    expect(result.labels).toHaveLength(2);
    expect(typeof result.labels[0]).toBe('string');
  });

  describe('epoch millisecond timestamps', () => {
    const epochData: DataItem[] = [
      { time: 1774600409552, value: 100 },
      { time: 1774600286490, value: 200 },
      { time: 1774600235300, value: 150 },
    ];

    it('converts epoch millisecond numbers to Date objects', () => {
      const configuration = {
        categories: 'time',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, epochData);

      expect(result.labels).toHaveLength(3);
      result.labels.forEach((label) => {
        expect(label instanceof Date).toBe(true);
      });
    });

    it('correctly converts epoch ms to expected Date values', () => {
      const configuration = {
        categories: 'time',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, epochData);

      expect(result.labels[0]).toEqual(new Date(1774600409552));
      expect(result.labels[1]).toEqual(new Date(1774600286490));
      expect(result.labels[2]).toEqual(new Date(1774600235300));
    });

    it('handles epoch ms as strings', () => {
      const stringEpochData: DataItem[] = [
        { time: '1774600409552', value: 100 },
        { time: '1774600286490', value: 200 },
      ];

      const configuration = {
        categories: 'time',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, stringEpochData);

      result.labels.forEach((label) => {
        expect(label instanceof Date).toBe(true);
      });
      expect(result.labels[0]).toEqual(new Date(1774600409552));
    });

    it('does not treat small numbers as epoch ms timestamps', () => {
      const smallNumberData: DataItem[] = [
        { time: 2020, value: 100 },
        { time: 2021, value: 200 },
      ];

      const configuration = {
        categories: 'time',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, smallNumberData);

      result.labels.forEach((label) => {
        expect(label instanceof Date).toBe(true);
      });
    });

    it('returns correct datasets alongside epoch ms labels', () => {
      const configuration = {
        categories: 'time',
        values: 'value',
      } as unknown as ConfigurationModel;

      const result = getTimeSeriesPlotData(configuration, epochData);

      expect(result.datasets).toHaveLength(1);
      expect(result.datasets[0].data).toEqual([100, 200, 150]);
    });
  });
});
