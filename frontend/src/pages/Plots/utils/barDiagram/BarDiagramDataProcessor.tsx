// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import { aggregateDataByCategory, createBarDatasets, DataRecord, BarDataset } from '@ldt-pv/shared';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import formatString from '../../../../utils/formatString';
import { convertValuesToArray, DataItem } from '../shared';

export interface BarDiagramResult {
  type: 'bar';
  title: string;
  labels: (string | number)[];
  datasets: ChartDataset<'bar'>[];
  xAxisTitle: string;
  yAxisTitle: string;
  indexAxis?: 'x' | 'y';
}

export default function getBarDiagramData(
  configuration: ConfigurationModel,
  data: DataItem[],
): BarDiagramResult {
  const valuesArray = convertValuesToArray(configuration.values);

  if (!configuration.categories || valuesArray.length === 0 || data.length === 0) {
    const isHorizontal = configuration.barStyle === 'HORIZONTAL';
    return {
      type: 'bar' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
      xAxisTitle: isHorizontal ? configuration.yAxisTitle || '' : configuration.xAxisTitle || '',
      yAxisTitle: isHorizontal ? configuration.xAxisTitle || '' : configuration.yAxisTitle || '',
      indexAxis: isHorizontal ? 'y' : 'x',
    };
  }

  const { categories, valuesBySeries } = aggregateDataByCategory(
    data as DataRecord[],
    configuration.categories,
    valuesArray,
  );

  const isHorizontal = configuration.barStyle === 'HORIZONTAL';

  const sharedDatasets = createBarDatasets(categories, valuesArray, valuesBySeries);

  const datasets: ChartDataset<'bar'>[] = sharedDatasets.map((dataset: BarDataset) => ({
    ...dataset,
    label: formatString(dataset.label),
  }));

  const result: BarDiagramResult = {
    type: 'bar' as const,
    title: configuration.title || '',
    labels: categories,
    datasets,
    xAxisTitle: isHorizontal ? configuration.yAxisTitle || '' : configuration.xAxisTitle || '',
    yAxisTitle: isHorizontal ? configuration.xAxisTitle || '' : configuration.yAxisTitle || '',
    indexAxis: isHorizontal ? 'y' : 'x',
  };

  return result;
}
