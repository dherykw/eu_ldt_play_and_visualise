// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { DataItem, DEFAULT_COLORS } from '../shared';

export interface ScatterSeriesData {
  type: 'scatter';
  mode: 'markers' | 'lines';
  name: string;
  x: (string | number)[];
  y: (string | number)[];
  marker: {
    color: string | string[];
    size?: number | number[];
  };
}

interface ScatterPlotResult {
  title: string;
  data: ScatterSeriesData[];
  xAxisTitle: string;
  yAxisTitle: string;
}

const createScatterDataByColumns = (
  xColumn: string,
  yColumn: string,
  colorColumn: string | undefined,
  sizeColumn: string | undefined,
  data: DataItem[],
): ScatterSeriesData[] => {
  const xValues = data.map((item) => item[xColumn]);
  const yValues = data.map((item) => item[yColumn]);

  let sizes: number | number[] = 8; // Default size

  if (colorColumn) {
    // Group by color column values and create separate series
    const uniqueColors = [...new Set(data.map((item) => item[colorColumn]))];

    return uniqueColors.map((colorValue, idx) => {
      const filteredData = data.filter((item) => item[colorColumn] === colorValue);
      const seriesX = filteredData.map((item) => item[xColumn]);
      const seriesY = filteredData.map((item) => item[yColumn]);

      let seriesSizes: number | number[] = 8;
      if (sizeColumn) {
        seriesSizes = filteredData.map((item) => {
          const size = Number(item[sizeColumn]);
          return Number.isNaN(size) ? 8 : Math.max(4, Math.min(20, size));
        });
      }

      return {
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: String(colorValue),
        x: seriesX,
        y: seriesY,
        marker: {
          color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
          size: seriesSizes,
        },
      };
    });
  }

  if (sizeColumn) {
    sizes = data.map((item) => {
      const size = Number(item[sizeColumn]);
      return Number.isNaN(size) ? 8 : Math.max(4, Math.min(20, size));
    });
  }

  const singleColor = DEFAULT_COLORS[0];

  return [
    {
      type: 'scatter' as const,
      mode: 'markers' as const,
      name: 'Data Points',
      x: xValues,
      y: yValues,
      marker: {
        color: singleColor,
        size: sizes,
      },
    },
  ];
};

export default function getScatterPlotData(
  configuration: ConfigurationModel,
  data: DataItem[],
): ScatterPlotResult {
  if (!data.length) {
    return {
      title: configuration.title || 'Scatter Plot',
      data: [],
      xAxisTitle: configuration.xAxisTitle,
      yAxisTitle: configuration.yAxisTitle,
    };
  }

  const xColumn = configuration.xAxis;
  const yColumn = configuration.yAxis;
  const colorColumn = configuration.colorBy;
  const sizeColumn = configuration.sizeBy;

  if (!xColumn || !yColumn) {
    return {
      title: configuration.title || 'Scatter Plot',
      data: [],
      xAxisTitle: configuration.xAxisTitle,
      yAxisTitle: configuration.yAxisTitle,
    };
  }

  const scatterData = createScatterDataByColumns(xColumn, yColumn, colorColumn, sizeColumn, data);

  return {
    title: configuration.title || `${yColumn} vs ${xColumn}`,
    data: scatterData,
    xAxisTitle: configuration.xAxisTitle,
    yAxisTitle: configuration.yAxisTitle,
  };
}
