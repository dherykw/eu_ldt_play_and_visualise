// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { convertValuesToArray, DEFAULT_COLORS } from './shared.js';

interface PieChartResult {
  type: 'pie';
  title: string;
  labels: (string | number)[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor: string[];
    borderColor: string[];
    borderWidth: number;
  }>;
}

function aggregateDataByCategory(
  data: Record<string, unknown>[],
  categoryField: string,
  valueFields: string[]
): {
  categories: string[];
  valuesBySeries: number[][];
} {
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
  const valuesBySeries = valueFields.map((field) =>
    categories.map((category) => aggregationMap.get(category)![field])
  );

  return { categories, valuesBySeries };
}

export default function buildPieChartConfig(
  plot: any,
  data: Record<string, unknown>[]
): PieChartResult {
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
    valuesArray
  );

  const datasets = valuesArray.map((valueKey, idx) => {
    const values = valuesBySeries[idx];

    const backgroundColor = categories.map(
      (_, segmentIdx) => DEFAULT_COLORS[segmentIdx % DEFAULT_COLORS.length]
    );
    const borderColor = backgroundColor.map((color) =>
      color.replace('0.7', '1')
    );

    return {
      label: valueKey,
      data: values,
      backgroundColor,
      borderColor,
      borderWidth: 1,
    };
  });

  const firstDataset = datasets[0];
  const total = firstDataset.data.reduce(
    (acc: number, val: number) => acc + val,
    0
  );
  const labelsWithPercentages = categories.map((category, idx) => {
    const value = firstDataset.data[idx];
    const percentage = ((value / total) * 100).toFixed(1);
    return `${category} (${percentage}%)`;
  });

  return {
    type: 'pie' as const,
    title: configuration.title ?? plot.name ?? 'Pie Chart',
    labels: labelsWithPercentages,
    datasets,
  };
}
