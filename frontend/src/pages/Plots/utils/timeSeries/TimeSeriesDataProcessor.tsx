// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import {
  parseCategoriesToDates,
  createTimeSeriesDatasets,
  DataRecord,
  TimeSeriesDataset as SharedTimeSeriesDataset,
  TimeSeriesResult as BaseTimeSeriesResult,
} from '@ldt-pv/shared';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { convertValuesToArray, DataItem } from '../shared';

export interface TimeSeriesDataset extends ChartDataset<'line'> {
  data: (number | null)[];
}

export interface TimeSeriesResult extends Omit<BaseTimeSeriesResult, 'datasets'> {
  datasets: TimeSeriesDataset[];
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

  const categories = data.map((item) => item[categoriesColumn]);
  const labels = parseCategoriesToDates(categories);

  const valuesArray = convertValuesToArray(valuesColumn);
  const sharedDatasets = createTimeSeriesDatasets(data as DataRecord[], valuesArray);

  const datasets: TimeSeriesDataset[] = sharedDatasets.map((dataset: SharedTimeSeriesDataset) => ({
    ...dataset,
    pointRadius: 2,
    pointHoverRadius: 4,
  }));

  const valuesLabel = Array.isArray(valuesColumn) ? valuesColumn.join(', ') : valuesColumn;

  const result: TimeSeriesResult = {
    type: 'line' as const,
    title: configuration.title || `Time Series: ${valuesLabel} over ${categoriesColumn}`,
    labels,
    datasets,
    xAxisTitle: configuration.xAxisTitle || categoriesColumn,
    yAxisTitle: configuration.yAxisTitle || valuesLabel,
  };

  return result;
}
