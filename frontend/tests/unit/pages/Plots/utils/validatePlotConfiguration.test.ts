// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel, PlotType } from '../../../../../src/models/plots.model';
import { DataItem } from '../../../../../src/pages/Plots/utils/shared';
import validatePlotConfiguration from '../../../../../src/pages/Plots/utils/validatePlotConfiguration';

function numericData(): DataItem[] {
  return [
    { category: 'A', value: 10, amount: 20 },
    { category: 'B', value: 30, amount: 40 },
  ];
}

function dateData(): DataItem[] {
  return [
    { date: '2024-01-15', value: 10, amount: 20 },
    { date: '2024-02-20', value: 30, amount: 40 },
  ];
}

function epochMsData(): DataItem[] {
  return [
    { time: 1774600409552, value: 10, amount: 20 },
    { time: 1774600286490, value: 30, amount: 40 },
  ];
}

function emptyColumnData(): DataItem[] {
  return [
    { category: '', value: 10 },
    { category: '', value: 20 },
  ];
}

function nonNumericData(): DataItem[] {
  return [
    { category: 'A', label: 'foo' },
    { category: 'B', label: 'bar' },
  ];
}

function cfg(overrides: Record<string, string>): ConfigurationModel {
  return overrides as ConfigurationModel;
}

describe('validatePlotConfiguration', () => {
  describe('edge cases', () => {
    it('returns valid when data is null', () => {
      const result = validatePlotConfiguration(
        'BAR_DIAGRAM',
        cfg({ categories: 'category', values: 'value' }),
        null as unknown as DataItem[],
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid when data is undefined', () => {
      const result = validatePlotConfiguration(
        'BAR_DIAGRAM',
        cfg({ categories: 'category', values: 'value' }),
        undefined as unknown as DataItem[],
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid when data is an empty array', () => {
      const result = validatePlotConfiguration(
        'BAR_DIAGRAM',
        cfg({ categories: 'category', values: 'value' }),
        [],
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid for an unknown plot type', () => {
      const result = validatePlotConfiguration('UNKNOWN_TYPE' as PlotType, cfg({}), numericData());
      expect(result).toEqual({ valid: true });
    });
  });

  describe('BAR_DIAGRAM', () => {
    const plotType: PlotType = 'BAR_DIAGRAM';

    it('returns valid for correct configuration with single value', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'value' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid for correct configuration with multiple values (JSON array)', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: '["value","amount"]' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns invalid when categories column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'nonexistent', values: 'value' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when categories column is empty', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'value' }),
        emptyColumnData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when categories column is a date', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'date', values: 'value' }),
        dateData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when value column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'nonexistent' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when value column is not numeric', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'label' }),
        nonNumericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when one of multiple value columns is not numeric', () => {
      const data: DataItem[] = [
        { category: 'A', value: 10, label: 'foo' },
        { category: 'B', value: 20, label: 'bar' },
      ];
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: '["value","label"]' }),
        data,
      );
      expect(result).toEqual({ valid: false });
    });
  });

  describe('PIE_CHART', () => {
    const plotType: PlotType = 'PIE_CHART';

    it('returns valid for correct configuration', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'value' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns invalid when categories column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'nonexistent', values: 'value' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when categories column is empty', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'value' }),
        emptyColumnData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when categories column is a date', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'date', values: 'value' }),
        dateData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when values column is not numeric', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'label' }),
        nonNumericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when values column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'nonexistent' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });
  });

  describe('TIME_SERIES_PLOT', () => {
    const plotType: PlotType = 'TIME_SERIES_PLOT';

    it('returns valid for correct configuration', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'date', values: 'value' }),
        dateData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid for multiple value columns', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'date', values: '["value","amount"]' }),
        dateData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns invalid when categories column is not a date', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'category', values: 'value' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when categories column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'nonexistent', values: 'value' }),
        dateData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when value column is not numeric', () => {
      const data: DataItem[] = [
        { date: '2024-01-15', label: 'foo' },
        { date: '2024-02-20', label: 'bar' },
      ];
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'date', values: 'label' }),
        data,
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when value column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'date', values: 'nonexistent' }),
        dateData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns valid when categories column contains epoch millisecond timestamps', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'time', values: 'value' }),
        epochMsData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid for epoch ms timestamps with multiple value columns', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ categories: 'time', values: '["value","amount"]' }),
        epochMsData(),
      );
      expect(result).toEqual({ valid: true });
    });
  });

  describe('SCATTERPLOT', () => {
    const plotType: PlotType = 'SCATTERPLOT';

    it('returns valid for correct configuration', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ xAxis: 'value', yAxis: 'amount' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns invalid when xAxis column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ xAxis: 'nonexistent', yAxis: 'amount' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when yAxis column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ xAxis: 'value', yAxis: 'nonexistent' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when xAxis column is not numeric', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ xAxis: 'category', yAxis: 'value' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when yAxis column is not numeric', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ xAxis: 'value', yAxis: 'category' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when xAxis column is empty', () => {
      const data: DataItem[] = [
        { x: '', y: 10 },
        { x: '', y: 20 },
      ];
      const result = validatePlotConfiguration(plotType, cfg({ xAxis: 'x', yAxis: 'y' }), data);
      expect(result).toEqual({ valid: false });
    });
  });

  describe('HISTOGRAM', () => {
    const plotType: PlotType = 'HISTOGRAM';

    it('returns valid for correct configuration', () => {
      const result = validatePlotConfiguration(plotType, cfg({ values: 'value' }), numericData());
      expect(result).toEqual({ valid: true });
    });

    it('returns invalid when values column does not exist', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'nonexistent' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when values column is not numeric', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'label' }),
        nonNumericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when values column is empty', () => {
      const data: DataItem[] = [{ values: '' }, { values: '' }];
      const result = validatePlotConfiguration(plotType, cfg({ values: 'values' }), data);
      expect(result).toEqual({ valid: false });
    });

    it('returns valid when interval is within range', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: '50' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid when interval is at minimum boundary (1)', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: '1' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid when interval is at maximum boundary (100)', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: '100' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid when interval is empty', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: '' }),
        numericData(),
      );
      expect(result).toEqual({ valid: true });
    });

    it('returns valid when interval is not provided', () => {
      const result = validatePlotConfiguration(plotType, cfg({ values: 'value' }), numericData());
      expect(result).toEqual({ valid: true });
    });

    it('returns invalid when interval exceeds 100', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: '101' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when interval is 0', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: '0' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when interval is negative', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: '-5' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });

    it('returns invalid when interval is not a number', () => {
      const result = validatePlotConfiguration(
        plotType,
        cfg({ values: 'value', interval: 'abc' }),
        numericData(),
      );
      expect(result).toEqual({ valid: false });
    });
  });
});
