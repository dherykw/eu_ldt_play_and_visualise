// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { convertValuesToArray, DataItem, DEFAULT_COLORS } from '../shared';

export interface PieSeriesData {
  type: 'pie';
  labels: (string | number)[];
  values: (string | number)[];
  marker: {
    colors: string[];
  };
}

interface PieChartResult {
  title: string;
  data: PieSeriesData[];
}

const createPieDataByColumnValues = (
  configLegend: string,
  configValues: string,
  data: DataItem[],
): PieSeriesData[] => {
  const valuesArray = convertValuesToArray(configValues);
  const valueKey = valuesArray[0];

  const labels = data.map((item) => item[configLegend]);
  const values = data.map((item) => item[valueKey]);

  return [
    {
      type: 'pie' as const,
      labels,
      values,
      marker: {
        colors: DEFAULT_COLORS.slice(0, data.length),
      },
    },
  ];
};

const createPieDataByColumnNames = (
  configCategories: string,
  configValues: string,
  data: DataItem[],
): PieSeriesData[] => {
  const valuesArray = convertValuesToArray(configValues);
  const valueKey = valuesArray[0];

  const labels = data.map((item) => item[configCategories]);
  const values = data.map((item) => item[valueKey]);

  return [
    {
      type: 'pie' as const,
      labels,
      values,
      marker: {
        colors: DEFAULT_COLORS.slice(0, data.length),
      },
    },
  ];
};

export default function getPieChartData(
  configuration: ConfigurationModel,
  data: DataItem[],
): PieChartResult {
  let pieData: PieSeriesData[] = [];
  if (configuration.categories && configuration.values) {
    pieData = createPieDataByColumnNames(configuration.categories, configuration.values, data);
  } else if (configuration.legend && configuration.values) {
    pieData = createPieDataByColumnValues(configuration.legend, configuration.values, data);
  }

  return {
    title: configuration.title || '',
    data: pieData,
  };
}
