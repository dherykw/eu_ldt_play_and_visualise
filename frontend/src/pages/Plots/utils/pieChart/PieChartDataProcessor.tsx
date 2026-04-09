// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import {
  aggregateDataByCategory,
  createPieDatasets,
  createLabelsWithPercentages,
  DataRecord,
  PieDataset,
  PieChartResult as BasePieChartResult,
} from '@ldt-pv/shared';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { convertValuesToArray, DataItem } from '../shared';

export interface PieChartResult extends Omit<BasePieChartResult, 'datasets'> {
  datasets: ChartDataset<'pie'>[];
}

export default function getPieChartData(
  configuration: ConfigurationModel,
  data: DataItem[],
): PieChartResult {
  const categoryField = configuration.legend ?? configuration.categories;
  const valuesArray = convertValuesToArray(configuration.values);

  if (!categoryField || valuesArray.length === 0 || data.length === 0) {
    return {
      type: 'pie' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
    };
  }

  const { categories, valuesBySeries } = aggregateDataByCategory(
    data as DataRecord[],
    categoryField,
    valuesArray,
  );

  if (categories.length === 0) {
    return {
      type: 'pie' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
    };
  }

  const sharedDatasets = createPieDatasets(categories, valuesArray, valuesBySeries);

  const datasets: ChartDataset<'pie'>[] = sharedDatasets.map((dataset: PieDataset) => ({
    ...dataset,
  }));

  const firstDataset = sharedDatasets[0];
  const labelsWithPercentages = createLabelsWithPercentages(categories, firstDataset.data);

  const result: PieChartResult = {
    type: 'pie' as const,
    title: configuration.title || '',
    labels: labelsWithPercentages,
    datasets,
  };

  return result;
}
