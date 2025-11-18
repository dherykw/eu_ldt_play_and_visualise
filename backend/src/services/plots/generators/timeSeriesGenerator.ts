// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
const DEFAULT_COLORS = [
  'rgba(54, 162, 235, 1)',
  'rgba(255, 99, 132, 1)',
  'rgba(255, 206, 86, 1)',
  'rgba(75, 192, 192, 1)',
  'rgba(153, 102, 255, 1)',
  'rgba(255, 159, 64, 1)',
];

interface TimeSeriesDataset {
  label: string;
  data: (number | string | null)[];
  borderColor: string;
  backgroundColor: string;
  borderWidth: number;
  fill: boolean;
  tension: number;
  pointRadius: number;
  pointHoverRadius: number;
}

interface TimeSeriesResult {
  type: 'line';
  title: string;
  labels: (string | Date)[];
  datasets: TimeSeriesDataset[];
  xAxisTitle: string;
  yAxisTitle: string;
}

function convertValuesToArray(values: string | string[]): string[] {
  if (Array.isArray(values)) {
    return values;
  }
  return [values];
}

function parseCategoriesToDates(categories: unknown[]): (string | Date)[] {
  return categories.map((cat) => {
    const catString = String(cat);
    const dateValue = new Date(catString);
    return Number.isNaN(dateValue.getTime()) ? catString : dateValue;
  });
}

function createTimeSeriesDatasets(
  categoriesColumn: string,
  valuesColumn: string | string[],
  data: Record<string, unknown>[]
): {
  labels: (string | Date)[];
  datasets: TimeSeriesDataset[];
} {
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
      pointRadius: 4,
      pointHoverRadius: 6,
    };
  });

  return { labels, datasets };
}

export default function buildTimeSeriesConfig(
  plot: any,
  data: Record<string, unknown>[]
): TimeSeriesResult {
  const { configuration } = plot;

  const categoriesColumn = configuration.categories;
  const valuesColumn = configuration.values;

  if (!categoriesColumn || !valuesColumn) {
    throw new Error(
      'Both categories and values fields are required for time series plot'
    );
  }

  if (data.length === 0) {
    throw new Error('No data available for time series plot');
  }

  const { labels, datasets } = createTimeSeriesDatasets(
    categoriesColumn,
    valuesColumn,
    data
  );

  const valuesLabel = Array.isArray(valuesColumn)
    ? valuesColumn.join(', ')
    : valuesColumn;

  return {
    type: 'line' as const,
    title:
      configuration.title ??
      plot.name ??
      `Time Series: ${valuesLabel} over ${categoriesColumn}`,
    labels,
    datasets,
    xAxisTitle: configuration.xAxisTitle ?? categoriesColumn,
    yAxisTitle: configuration.yAxisTitle ?? valuesLabel,
  };
}
