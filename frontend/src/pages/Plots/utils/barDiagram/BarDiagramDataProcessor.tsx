// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import formatString from '../../../../utils/formatString';
import { convertValuesToArray, DataItem, DEFAULT_COLORS } from '../shared';

export interface BarDiagramResult {
  type: 'bar';
  title: string;
  labels: (string | number)[];
  datasets: ChartDataset<'bar'>[];
  xAxisTitle: string;
  yAxisTitle: string;
  indexAxis?: 'x' | 'y';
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
      xAxisTitle: isHorizontal
        ? configuration.yAxisTitle || 'Values'
        : configuration.xAxisTitle || 'Categories',
      yAxisTitle: isHorizontal
        ? configuration.xAxisTitle || 'Categories'
        : configuration.yAxisTitle || 'Values',
      indexAxis: isHorizontal ? 'y' : 'x',
    };
  }

  const { categories, valuesBySeries } = aggregateDataByCategory(
    data,
    configuration.categories,
    valuesArray,
  );

  const isHorizontal = configuration.barStyle === 'HORIZONTAL';

  const datasets: ChartDataset<'bar'>[] = valuesArray.map((valueKey, idx) => {
    const values = valuesBySeries[idx];

    let backgroundColor: string | string[];
    let borderColor: string | string[];

    if (valuesArray.length === 1) {
      backgroundColor = categories.map(
        (_, barIdx) => DEFAULT_COLORS[barIdx % DEFAULT_COLORS.length],
      );
      borderColor = backgroundColor.map((color) => color.replace('0.7', '1'));
    } else {
      backgroundColor = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
      borderColor = backgroundColor.replace('0.7', '1');
    }

    return {
      label: formatString(valueKey),
      data: values,
      backgroundColor,
      borderColor,
      borderWidth: 1,
    };
  });

  return {
    type: 'bar' as const,
    title: configuration.title || '',
    labels: categories,
    datasets,
    xAxisTitle: isHorizontal
      ? configuration.yAxisTitle || 'Values'
      : configuration.xAxisTitle || 'Categories',
    yAxisTitle: isHorizontal
      ? configuration.xAxisTitle || 'Categories'
      : configuration.yAxisTitle || 'Values',
    indexAxis: isHorizontal ? 'y' : 'x',
  };
}
