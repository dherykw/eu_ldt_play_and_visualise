// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../../src/models/dataLayers.model';
import getPieChartData from '../../../../../src/pages/Plots/utils/pieChart/PieChartDataProcessor';
import { DataItem, DEFAULT_COLORS } from '../../../../../src/pages/Plots/utils/shared';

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

describe('getPieChartData', () => {
  const mockData: DataItem[] = [
    { category: 'Residential', value1: 150, value2: 50 },
    { category: 'Commercial', value1: 250, value2: 100 },
    { category: 'Industrial', value1: 400, value2: 150 },
    { category: 'Public', value1: 100, value2: 30 },
  ];

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('returns empty data and labels if no categoryField or values provided', () => {
    const configuration = {
      title: 'Empty Pie',
      values: [],
    } as unknown as ConfigurationModel;

    const result = getPieChartData(configuration, []);

    expect(result.type).toBe('pie');
    expect(result.labels).toEqual([]);
    expect(result.datasets).toEqual([]);
    expect(result.title).toBe('Empty Pie');
  });

  it('aggregates data by category and creates multiple datasets', () => {
    const configuration = {
      title: 'Energy Distribution',
      categories: 'category',
      values: ['value1', 'value2'],
    } as unknown as ConfigurationModel;

    const result = getPieChartData(configuration, mockData);

    expect(result.type).toBe('pie');
    expect(result.title).toBe('Energy Distribution');
    expect(result.labels).toHaveLength(4);

    result.labels.forEach((label, idx) => {
      expect(label).toMatch(new RegExp(`${mockData[idx].category} \\(\\d+\\.\\d%\\)`));
    });

    expect(result.datasets).toHaveLength(2);

    const sumValues1 = mockData.reduce((acc, curr) => acc + Number(curr.value1), 0);
    const sumValues2 = mockData.reduce((acc, curr) => acc + Number(curr.value2), 0);

    expect(result.datasets[0].data.reduce((a, b) => a + Number(b), 0)).toBe(sumValues1);
    expect(result.datasets[1].data.reduce((a, b) => a + Number(b), 0)).toBe(sumValues2);

    expect(result.datasets[0].backgroundColor).toHaveLength(mockData.length);
    expect(result.datasets[0].borderColor).toHaveLength(mockData.length);
  });

  it('prioritizes legend over categories if legend provided', () => {
    const configuration = {
      legend: 'category',
      categories: 'unused',
      values: 'value1',
    } as unknown as ConfigurationModel;

    const result = getPieChartData(configuration, mockData);

    expect(result.labels[0]).toMatch(new RegExp(`${mockData[0].category}`));
  });

  it('handles numeric category labels correctly', () => {
    const numericData: DataItem[] = [
      { id: 1, value1: 100 },
      { id: 2, value1: 200 },
      { id: 3, value1: 300 },
    ];

    const configuration = {
      categories: 'id',
      values: 'value1',
    } as unknown as ConfigurationModel;

    const result = getPieChartData(configuration, numericData);

    expect(result.labels[0]).toContain('1');
    expect(result.labels).toHaveLength(3);
  });

  it('handles single data point', () => {
    const singleData: DataItem[] = [{ category: 'Single', value1: 100 }];

    const configuration = {
      categories: 'category',
      values: 'value1',
    } as unknown as ConfigurationModel;

    const result = getPieChartData(configuration, singleData);

    expect(result.labels).toHaveLength(1);
    expect(result.datasets[0].data).toEqual([100]);
    expect(result.datasets[0].backgroundColor).toEqual([DEFAULT_COLORS[0]]);
  });

  it('returns empty labels and datasets when categoryField is missing', () => {
    const configuration = {
      values: 'value1',
    } as unknown as ConfigurationModel;

    const result = getPieChartData(configuration, mockData);

    expect(result.labels).toEqual([]);
    expect(result.datasets).toEqual([]);
  });
});
