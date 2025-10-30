// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import formatString from '../../../../utils/formatString';
import { convertValuesToArray, DataItem, DEFAULT_COLORS } from '../shared';

export interface BarSeriesData {
  type: 'bar';
  name: string;
  x: (string | number)[];
  y: (string | number | null)[];
  orientation?: 'h' | 'v';
  marker: {
    color: string | string[];
  };
}

interface BarDiagramResult {
  title: string;
  data: BarSeriesData[];
  xAxisTitle: string;
  yAxisTitle: string;
}

const createBarDataByColumnNames = (
  configCategories: string,
  configValues: string | string[],
  data: DataItem[],
  isHorizontal: boolean = false,
): BarSeriesData[] => {
  const categories = data.map((item) => item[configCategories]);
  const valuesArray = convertValuesToArray(configValues);
  const values = valuesArray.map((valueKey) => data.map((item) => item[valueKey]));

  return valuesArray.map((valueKey, idx) => {
    let colors: string | string[];
    if (valuesArray.length === 1) {
      colors = categories.map((_, barIdx) => DEFAULT_COLORS[barIdx % DEFAULT_COLORS.length]);
    } else {
      colors = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
    }

    // Horizontal graphs, swap x and y
    const xData = isHorizontal ? values[idx] : categories;
    const yData = isHorizontal ? categories : values[idx];

    return {
      type: 'bar' as const,
      name: formatString(valueKey),
      x: xData,
      y: yData,
      orientation: isHorizontal ? 'h' : 'v',
      marker: {
        color: colors,
      },
    };
  });
};

export default function getBarDiagramData(
  configuration: ConfigurationModel,
  data: DataItem[],
): BarDiagramResult {
  const isHorizontal = configuration.barStyle === 'HORIZONTAL';
  const barData: BarSeriesData[] = createBarDataByColumnNames(
    configuration.categories,
    configuration.values,
    data,
    isHorizontal,
  );

  return {
    title: configuration.title || '',
    data: barData,
    xAxisTitle: configuration.xAxisTitle || '',
    yAxisTitle: configuration.yAxisTitle || '',
  };
}
