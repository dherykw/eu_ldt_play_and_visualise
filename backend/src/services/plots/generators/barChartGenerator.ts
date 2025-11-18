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
];

interface BarChartResult {
  type: 'bar';
  title: string;
  labels: (string | number)[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor: string | string[];
    borderColor: string | string[];
    borderWidth: number;
  }>;
  xAxisTitle: string;
  yAxisTitle: string;
  indexAxis?: 'x' | 'y';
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

export default function buildBarChartConfig(
  plot: any,
  data: Record<string, unknown>[]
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
    valuesArray
  );

  const isHorizontal = configuration.barStyle === 'HORIZONTAL';

  const datasets = valuesArray.map((valueKey, idx) => {
    const values = valuesBySeries[idx];

    let backgroundColor: string | string[];
    let borderColor: string | string[];

    if (valuesArray.length === 1) {
      backgroundColor = categories.map(
        (_, barIdx) => DEFAULT_COLORS[barIdx % DEFAULT_COLORS.length]
      );
      borderColor = backgroundColor.map((color) => color.replace('0.7', '1'));
    } else {
      backgroundColor = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
      borderColor = backgroundColor.replace('0.7', '1');
    }

    return {
      label: valueKey,
      data: values,
      backgroundColor,
      borderColor,
      borderWidth: 1,
    };
  });

  return {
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
}
