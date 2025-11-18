// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */

const DEFAULT_COLORS = [
  'rgba(54, 162, 235, 0.7)',
  'rgba(255, 99, 132, 0.7)',
  'rgba(255, 206, 86, 0.7)',
  'rgba(75, 192, 192, 0.7)',
  'rgba(153, 102, 255, 0.7)',
  'rgba(255, 159, 64, 0.7)',
  'rgba(255, 205, 210, 0.7)',
  'rgba(129, 199, 132, 0.7)',
  'rgba(179, 157, 219, 0.7)',
  'rgba(255, 167, 38, 0.7)',
];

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

function convertValuesToArray(values: string | string[]): string[] {
  return Array.isArray(values) ? values : [values];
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
