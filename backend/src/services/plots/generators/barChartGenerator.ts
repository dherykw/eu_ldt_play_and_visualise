// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  aggregateDataByCategory,
  createBarDatasets,
  DataRecord,
  BarDataset,
} from '@ldt-pv/shared';
import { convertValuesToArray } from './shared.js';

interface BarChartResult {
  type: 'bar';
  title: string;
  labels: (string | number)[];
  datasets: BarDataset[];
  xAxisTitle: string;
  yAxisTitle: string;
  indexAxis?: 'x' | 'y';
}

export default function buildBarChartConfig(
  plot: any,
  data: DataRecord[],
): BarChartResult {
  const { configuration } = plot;

  if (!configuration.categories) {
    throw new Error('No categories field specified in configuration');
  }
  if (!configuration.values) {
    throw new Error('No values field specified in configuration');
  }

  const valuesArray = convertValuesToArray(configuration.values);

  const { categories, valuesBySeries } = aggregateDataByCategory(
    data,
    configuration.categories,
    valuesArray,
  );

  const isHorizontal = configuration.barStyle === 'HORIZONTAL';

  const datasets = createBarDatasets(categories, valuesArray, valuesBySeries);

  const result: BarChartResult = {
    type: 'bar' as const,
    title: configuration.title ?? plot.name ?? 'Bar Chart',
    labels: categories,
    datasets,
    xAxisTitle: isHorizontal
      ? (configuration.yAxisTitle ?? 'Values')
      : (configuration.xAxisTitle ?? 'Categories'),
    yAxisTitle: isHorizontal
      ? (configuration.xAxisTitle ?? 'Categories')
      : (configuration.yAxisTitle ?? 'Values'),
    indexAxis: isHorizontal ? 'y' : 'x',
  };

  return result;
}
