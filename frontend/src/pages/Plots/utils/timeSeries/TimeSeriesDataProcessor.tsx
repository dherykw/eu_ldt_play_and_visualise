// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { convertValuesToArray, DataItem, DEFAULT_COLORS } from '../shared';

export interface TimeSeriesDataset extends ChartDataset<'line'> {
  data: (number | null)[];
}

export interface TimeSeriesResult {
  type: 'line';
  title: string;
  labels: (string | Date)[];
  datasets: TimeSeriesDataset[];
  xAxisTitle: string;
  yAxisTitle: string;
}

function parseCategoriesToDates(categories: unknown[]): (string | Date)[] {
  return categories.map((cat) => {
    const numericValue = Number(cat);
    if (!Number.isNaN(numericValue) && numericValue >= 1e12 && numericValue < 1e13) {
      return new Date(numericValue);
    }
    const catString = String(cat);
    const dateValue = new Date(catString);
    return Number.isNaN(dateValue.getTime()) ? catString : dateValue;
  });
}

function createTimeSeriesData(
  categoriesColumn: string,
  valuesColumn: string,
  data: DataItem[],
): { labels: (string | Date)[]; datasets: TimeSeriesDataset[] } {
  const categories = data.map((item) => item[categoriesColumn]);
  const labels = parseCategoriesToDates(categories);

  const valuesArray = convertValuesToArray(valuesColumn);

  const datasets: TimeSeriesDataset[] = valuesArray.map((valueKey, idx) => {
    const values = data.map((item) => {
      const value = item[valueKey];
      if (value === null || value === undefined) return null;
      const numValue = Number(value);
      return Number.isNaN(numValue) ? null : numValue;
    });

    const color = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
    const backgroundColorWithAlpha = color.replace('1)', '0.1)');

    return {
      label: valueKey,
      data: values,
      borderColor: color,
      backgroundColor: backgroundColorWithAlpha,
      borderWidth: 2,
      fill: false,
      tension: 0.4,
      pointRadius: 2,
      pointHoverRadius: 4,
    };
  });

  return { labels, datasets };
}

export default function getTimeSeriesPlotData(
  configuration: ConfigurationModel,
  data: DataItem[],
): TimeSeriesResult {
  if (!data.length) {
    return {
      type: 'line' as const,
      title: configuration.title || 'Time Series Plot',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
    };
  }

  const categoriesColumn = configuration.categories;
  const valuesColumn = configuration.values;

  if (!categoriesColumn || !valuesColumn) {
    return {
      type: 'line' as const,
      title: configuration.title || 'Time Series Plot',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
    };
  }

  const { labels, datasets } = createTimeSeriesData(categoriesColumn, valuesColumn, data);

  const valuesLabel = Array.isArray(valuesColumn) ? valuesColumn.join(', ') : valuesColumn;

  return {
    type: 'line' as const,
    title: configuration.title || `Time Series: ${valuesLabel} over ${categoriesColumn}`,
    labels,
    datasets,
    xAxisTitle: configuration.xAxisTitle || categoriesColumn,
    yAxisTitle: configuration.yAxisTitle || valuesLabel,
  };
}
