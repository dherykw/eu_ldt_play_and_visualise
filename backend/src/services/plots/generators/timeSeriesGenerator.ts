// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  parseCategoriesToDates,
  createTimeSeriesDatasets,
  DataRecord,
  TimeSeriesResult,
  TimeSeriesDataset,
} from '@ldt-pv/shared';
import { convertValuesToArray } from './shared.js';

export default function buildTimeSeriesConfig(
  plot: any,
  data: DataRecord[],
): TimeSeriesResult<TimeSeriesDataset> {
  const { configuration } = plot;

  const categoriesColumn = configuration.categories;
  const valuesColumn = configuration.values;

  if (!categoriesColumn || !valuesColumn) {
    throw new Error(
      'Both categories and values fields are required for time series plot',
    );
  }

  if (data.length === 0) {
    throw new Error('No data available for time series plot');
  }

  const categories = data.map((item) => item[categoriesColumn]);
  const labels = parseCategoriesToDates(categories);

  const valuesArray = convertValuesToArray(valuesColumn);
  const datasets = createTimeSeriesDatasets(data, valuesArray);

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
