// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  aggregateDataByCategory,
  createPieDatasets,
  createLabelsWithPercentages,
  DataRecord,
  PieChartResult,
  PieDataset,
} from '@ldt-pv/shared';
import { convertValuesToArray } from './shared.js';

export default function buildPieChartConfig(
  plot: any,
  data: DataRecord[],
): PieChartResult<PieDataset> {
  const { configuration } = plot;

  const categoryField = configuration.legend ?? configuration.categories;
  if (!categoryField) {
    throw new Error('No legend or categories field specified in configuration');
  }
  if (!configuration.values) {
    throw new Error('No values field specified in configuration');
  }

  const valuesArray = convertValuesToArray(configuration.values);

  const { categories, valuesBySeries } = aggregateDataByCategory(
    data,
    categoryField,
    valuesArray,
  );

  const datasets = createPieDatasets(categories, valuesArray, valuesBySeries);

  const firstDataset = datasets[0];
  const labelsWithPercentages = createLabelsWithPercentages(
    categories,
    firstDataset.data,
  );

  return {
    type: 'pie' as const,
    title: configuration.title ?? plot.name ?? 'Pie Chart',
    labels: labelsWithPercentages,
    datasets,
  };
}
