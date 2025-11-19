// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it } from 'vitest';
import buildHistogramConfig from '../../../../../src/services/plots/generators/histogramGenerator';

describe('buildHistogramConfig', () => {
  it('should throw error if values field is missing', () => {
    const plot = { configuration: {} };
    expect(() => buildHistogramConfig(plot, [])).toThrow(
      'No values field specified in configuration'
    );
  });

  it('should throw error if no numeric values are found', () => {
    const plot = { configuration: { values: 'val' } };
    const data = [{ val: 'invalid' }, { val: 'text' }];
    expect(() => buildHistogramConfig(plot, data)).toThrow(
      'No numeric values found for histogram'
    );
  });

  it('should generate basic histogram with default bins', () => {
    const plot = {
      configuration: {
        values: 'value',
        title: 'Test Histogram',
      },
      name: 'PlotName',
    };
    const data = [
      { value: 1 },
      { value: 2 },
      { value: 3 },
      { value: 4 },
      { value: 5 },
      { value: 6 },
      { value: 7 },
      { value: 8 },
      { value: 9 },
      { value: 10 },
    ];
    const result = buildHistogramConfig(plot, data);

    expect(result.type).toBe('bar');
    expect(result.title).toBe('Test Histogram');
    expect(result.labels.length).toBe(10);
    expect(result.datasets.length).toBe(1);
    expect(result.datasets[0].label).toBe('Frequency of value');
    expect(result.datasets[0].barPercentage).toBe(1);
    expect(result.datasets[0].categoryPercentage).toBe(1);
    expect(result.indexAxis).toBe('x');
  });

  it('should use plot.name if title is not set', () => {
    const plot = {
      configuration: {
        values: 'val',
      },
      name: 'PlotName',
    };
    const data = [{ val: 1 }, { val: 2 }];
    const result = buildHistogramConfig(plot, data);
    expect(result.title).toBe('PlotName');
  });

  it('should use default title if not set', () => {
    const plot = {
      configuration: {
        values: 'val',
      },
    };
    const data = [{ val: 1 }, { val: 2 }];
    const result = buildHistogramConfig(plot, data);
    expect(result.title).toBe('Histogram of val');
  });

  it('should create bins with specified interval', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 5,
      },
    };
    const data = [{ val: 0 }, { val: 2 }, { val: 5 }, { val: 7 }, { val: 10 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.labels.length).toBe(5);
    expect(result.datasets[0].data.length).toBe(5);
  });

  it('should handle relative frequency type', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
        frequencyType: 'RELATIVE',
      },
    };
    const data = [{ val: 1 }, { val: 2 }, { val: 3 }, { val: 4 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.datasets[0].label).toBe('Relative Frequency (%) of val');
    const total = result.datasets[0].data.reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(100, 1);
  });

  it('should handle absolute frequency type', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
      },
    };
    const data = [{ val: 1 }, { val: 2 }, { val: 3 }, { val: 4 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.datasets[0].label).toBe('Frequency of val');
    const total = result.datasets[0].data.reduce((a, b) => a + b, 0);
    expect(total).toBe(4);
  });

  it('should respect minValue and maxValue configuration', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 5,
        minValue: 0,
        maxValue: 10,
      },
    };
    const data = [{ val: 1 }, { val: 5 }, { val: 9 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.labels[0]).toContain('0.00');
    expect(result.labels[result.labels.length - 1]).toContain('10.00');
  });

  it('should calculate minValue and maxValue from data if not provided', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 3,
      },
    };
    const data = [{ val: 5 }, { val: 10 }, { val: 15 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.labels[0]).toContain('5.00');
    expect(result.labels[result.labels.length - 1]).toContain('15.00');
  });

  it('should set indexAxis to y for horizontal histogram', () => {
    const plot = {
      configuration: {
        values: 'val',
        histogramStyle: 'HORIZONTAL',
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
      },
    };
    const data = [{ val: 1 }, { val: 2 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.indexAxis).toBe('y');
    expect(result.xAxisTitle).toBe('Y');
    expect(result.yAxisTitle).toBe('X');
  });

  it('should use default axis titles', () => {
    const plot = {
      configuration: {
        values: 'myValue',
      },
    };
    const data = [{ myValue: 1 }, { myValue: 2 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.xAxisTitle).toBe('myValue');
    expect(result.yAxisTitle).toBe('Frequency');
  });

  it('should parse numeric values from strings', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
      },
    };
    const data = [{ val: '1.5' }, { val: '2.5' }, { val: '3.5' }];
    const result = buildHistogramConfig(plot, data);

    expect(result.datasets[0].data.reduce((a, b) => a + b, 0)).toBe(3);
  });

  it('should filter out non-numeric values', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
      },
    };
    const data = [
      { val: 1 },
      { val: 'invalid' },
      { val: 2 },
      { val: null },
      { val: 3 },
    ];
    const result = buildHistogramConfig(plot, data);

    expect(result.datasets[0].data.reduce((a, b) => a + b, 0)).toBe(3);
  });

  it('should use fallback for invalid interval values', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 'invalid',
      },
    };
    const data = [{ val: 1 }, { val: 5 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.labels.length).toBe(10);
  });

  it('should use fallback for negative interval values', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: -5,
      },
    };
    const data = [{ val: 1 }, { val: 5 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.labels.length).toBe(10);
  });

  it('should place values in correct bins', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
        minValue: 0,
        maxValue: 10,
      },
    };
    const data = [
      { val: 2 },
      { val: 2.5 },
      { val: 7 },
      { val: 7.5 },
      { val: 7.8 },
    ];
    const result = buildHistogramConfig(plot, data);

    expect(result.datasets[0].data[0]).toBe(2);
    expect(result.datasets[0].data[1]).toBe(3);
  });

  it('should handle edge case where value equals maxValue', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
        minValue: 0,
        maxValue: 10,
      },
    };
    const data = [{ val: 0 }, { val: 5 }, { val: 10 }];
    const result = buildHistogramConfig(plot, data);

    const total = result.datasets[0].data.reduce((a, b) => a + b, 0);
    expect(total).toBe(3);
  });

  it('should ignore values outside min-max range', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
        minValue: 0,
        maxValue: 10,
      },
    };
    const data = [{ val: -5 }, { val: 5 }, { val: 15 }];
    const result = buildHistogramConfig(plot, data);

    const total = result.datasets[0].data.reduce((a, b) => a + b, 0);
    expect(total).toBe(1);
  });

  it('should fallback to data range if minValue >= maxValue', () => {
    const plot = {
      configuration: {
        values: 'val',
        interval: 2,
        minValue: 10,
        maxValue: 5,
      },
    };
    const data = [{ val: 1 }, { val: 3 }, { val: 5 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.labels[0]).toContain('1.00');
    expect(result.labels[result.labels.length - 1]).toContain('5.00');
  });

  it('should apply correct colors to bars', () => {
    const plot = {
      configuration: {
        values: 'val',
      },
    };
    const data = [{ val: 1 }, { val: 2 }];
    const result = buildHistogramConfig(plot, data);

    expect(result.datasets[0].backgroundColor).toBe('rgba(75, 192, 192, 0.7)');
    expect(result.datasets[0].borderColor).toBe('rgba(75, 192, 192, 1)');
    expect(result.datasets[0].borderWidth).toBe(1);
  });
});
