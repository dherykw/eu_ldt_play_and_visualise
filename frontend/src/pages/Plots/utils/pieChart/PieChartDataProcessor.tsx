// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { convertValuesToArray, DataItem, DEFAULT_COLORS } from '../shared';

export interface PieChartResult {
  type: 'pie';
  title: string;
  labels: (string | number)[];
  datasets: ChartDataset<'pie'>[];
}

function aggregateDataByCategory(
  data: DataItem[],
  categoryField: string,
  valueFields: string[],
): { categories: string[]; valuesBySeries: number[][] } {
  const aggregationMap = new Map<string, Record<string, number>>();

  data.forEach((item) => {
    const category = String(item[categoryField]);

    if (!aggregationMap.has(category)) {
      const initialValues: Record<string, number> = {};
      valueFields.forEach((field) => {
        initialValues[field] = 0;
      });
      aggregationMap.set(category, initialValues);
    }

    const categoryValues = aggregationMap.get(category)!;
    valueFields.forEach((field) => {
      categoryValues[field] += Number(item[field]) || 0;
    });
  });

  const categories = Array.from(aggregationMap.keys());
  const valuesBySeries = valueFields.map(
    (field) =>
      // eslint-disable-next-line implicit-arrow-linebreak
      categories.map((category) => aggregationMap.get(category)![field]),
    // eslint-disable-next-line function-paren-newline
  );

  return { categories, valuesBySeries };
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

  const { categories, valuesBySeries } = aggregateDataByCategory(data, categoryField, valuesArray);

  if (categories.length === 0) {
    return {
      type: 'pie' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
    };
  }

  const datasets: ChartDataset<'pie'>[] = valuesArray.map((valueKey, idx) => {
    const values = valuesBySeries[idx];

    const backgroundColor = categories.map(
      (_, segmentIdx) => DEFAULT_COLORS[segmentIdx % DEFAULT_COLORS.length],
    );
    const borderColor = backgroundColor.map((color) => color.replace('0.7', '1'));

    return {
      label: valueKey,
      data: values,
      backgroundColor,
      borderColor,
      borderWidth: 1,
    };
  });

  const firstDataset = datasets[0];
  const total = firstDataset.data.reduce((acc: number, val: number) => acc + val, 0);
  const labelsWithPercentages = categories.map((category, idx) => {
    const value = firstDataset.data[idx];
    const percentage = ((value / total) * 100).toFixed(1);
    return `${category} (${percentage}%)`;
  });

  return {
    type: 'pie' as const,
    title: configuration.title || '',
    labels: labelsWithPercentages,
    datasets,
  };
}
