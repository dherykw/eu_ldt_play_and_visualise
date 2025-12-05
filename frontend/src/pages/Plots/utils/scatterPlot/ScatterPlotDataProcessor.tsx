// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { DataItem, DEFAULT_COLORS } from '../shared';

interface ScatterDataset extends ChartDataset<'scatter'> {
  data: Array<{ x: number; y: number }>;
}

export interface ScatterPlotResult {
  type: 'scatter';
  title: string;
  labels: never[];
  datasets: ScatterDataset[];
  xAxisTitle: string;
  yAxisTitle: string;
}

const createScatterDataByColumns = (
  xColumn: string,
  yColumn: string,
  colorColumn: string | undefined,
  sizeColumn: string | undefined,
  data: DataItem[],
): ScatterDataset[] => {
  if (colorColumn) {
    const uniqueColors = [...new Set(data.map((item) => String(item[colorColumn])))];

    return uniqueColors.map((colorValue, idx) => {
      const filteredData = data.filter((item) => String(item[colorColumn]) === colorValue);

      const scatterPoints = filteredData
        .map((item) => {
          const xVal = Number(item[xColumn]);
          const yVal = Number(item[yColumn]);

          if (Number.isNaN(xVal) || Number.isNaN(yVal)) {
            return null;
          }

          return { x: xVal, y: yVal };
        })
        .filter((point): point is { x: number; y: number } => point !== null);

      let pointRadii: number | number[] = 5;
      let hoverRadii: number | number[] = 7;

      if (sizeColumn) {
        pointRadii = filteredData.map((item) => {
          const size = Number(item[sizeColumn]);
          return Number.isNaN(size) ? 5 : Math.max(3, Math.min(15, size));
        });
        hoverRadii = pointRadii.map((r: number) => r + 2);
      }

      return {
        label: colorValue,
        data: scatterPoints,
        backgroundColor: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        borderColor: DEFAULT_COLORS[idx % DEFAULT_COLORS.length].replace('0.7', '1'),
        pointRadius: pointRadii,
        pointHoverRadius: hoverRadii,
      };
    });
  }

  const scatterPoints = data
    .map((item) => {
      const xVal = Number(item[xColumn]);
      const yVal = Number(item[yColumn]);

      if (Number.isNaN(xVal) || Number.isNaN(yVal)) {
        return null;
      }

      return { x: xVal, y: yVal };
    })
    .filter((point): point is { x: number; y: number } => point !== null);

  let pointRadii: number | number[] = 5;
  let hoverRadii: number | number[] = 7;

  if (sizeColumn) {
    pointRadii = data.map((item) => {
      const size = Number(item[sizeColumn]);
      return Number.isNaN(size) ? 5 : Math.max(3, Math.min(15, size));
    });
    hoverRadii = pointRadii.map((r: number) => r + 2);
  }

  return [
    {
      label: '',
      data: scatterPoints,
      backgroundColor: DEFAULT_COLORS[0],
      borderColor: DEFAULT_COLORS[0].replace('0.7', '1'),
      pointRadius: pointRadii,
      pointHoverRadius: hoverRadii,
    },
  ];
};

export default function getScatterPlotData(
  configuration: ConfigurationModel,
  data: DataItem[],
): ScatterPlotResult {
  if (!data.length) {
    return {
      type: 'scatter' as const,
      title: configuration.title || 'Scatter Plot',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
    };
  }

  const xColumn = configuration.xAxis;
  const yColumn = configuration.yAxis;
  const colorColumn = configuration.colorBy;
  const sizeColumn = configuration.sizeBy;

  if (!xColumn || !yColumn) {
    return {
      type: 'scatter' as const,
      title: configuration.title || 'Scatter Plot',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
    };
  }

  const datasets = createScatterDataByColumns(xColumn, yColumn, colorColumn, sizeColumn, data);

  return {
    type: 'scatter' as const,
    title: configuration.title || `${yColumn} vs ${xColumn}`,
    labels: [],
    datasets,
    xAxisTitle: configuration.xAxisTitle,
    yAxisTitle: configuration.yAxisTitle,
  };
}
