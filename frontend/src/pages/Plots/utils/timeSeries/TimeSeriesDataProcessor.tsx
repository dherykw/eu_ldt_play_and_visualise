// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { convertValuesToArray, DataItem, DEFAULT_COLORS } from '../shared';

export interface TimeSeriesData {
  type: 'scatter';
  mode: 'lines';
  name: string;
  x: (string | Date)[];
  y: (string | number)[];
  line?: {
    color: string;
    width?: number;
  };
  marker?: {
    color: string;
    size?: number;
  };
}

interface TimeSeriesResult {
  title: string;
  data: TimeSeriesData[];
  xAxisTitle: string;
  yAxisTitle: string;
}

const createTimeSeriesData = (
  categoriesColumn: string,
  valuesColumn: string,
  data: DataItem[],
): TimeSeriesData[] => {
  const categories = data.map((item) => item[categoriesColumn]);
  const valuesArray = convertValuesToArray(valuesColumn);
  // Convert categories to Date objects when possible
  const dateCategories = categories.map((cat) => {
    const catString = String(cat);
    const dateValue = new Date(catString);
    return Number.isNaN(dateValue.getTime()) ? catString : dateValue;
  });

  return valuesArray.map((valueKey, idx) => {
    const values = data.map((item) => item[valueKey]);
    const color = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

    return {
      type: 'scatter' as const,
      mode: 'lines' as const,
      name: valueKey,
      x: dateCategories,
      y: values,
      line: {
        color,
        width: 2,
      },
      marker: {
        color,
        size: 6,
      },
    };
  });
};

export default function getTimeSeriesPlotData(
  configuration: ConfigurationModel,
  data: DataItem[],
): TimeSeriesResult {
  if (!data.length) {
    return {
      title: configuration.title || 'Time Series Plot',
      data: [],
      xAxisTitle: configuration.xAxisTitle,
      yAxisTitle: configuration.yAxisTitle,
    };
  }

  const categoriesColumn = configuration.categories;
  const valuesColumn = configuration.values;

  if (!categoriesColumn || !valuesColumn) {
    return {
      title: configuration.title || 'Time Series Plot',
      data: [],
      xAxisTitle: configuration.xAxisTitle,
      yAxisTitle: configuration.yAxisTitle,
    };
  }

  const timeSeriesData = createTimeSeriesData(categoriesColumn, valuesColumn, data);

  return {
    title: configuration.title || `Time Series: ${valuesColumn} over ${categoriesColumn}`,
    data: timeSeriesData,
    xAxisTitle: configuration.xAxisTitle,
    yAxisTitle: configuration.yAxisTitle,
  };
}
