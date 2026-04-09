// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  createScatterDatasets,
  DataRecord,
  ScatterDataset,
} from '@ldt-pv/shared';

interface ScatterResult {
  type: 'scatter';
  title: string;
  labels: never[];
  datasets: ScatterDataset[];
  xAxisTitle: string;
  yAxisTitle: string;
}

export default function buildScatterPlotConfig(
  plot: any,
  data: DataRecord[],
): ScatterResult {
  const { configuration } = plot;

  const xColumn = configuration.xAxis;
  const yColumn = configuration.yAxis;

  if (!xColumn || !yColumn) {
    throw new Error(
      'Both xAxis and yAxis fields are required for scatter plot',
    );
  }

  if (data.length === 0) {
    throw new Error('No data available for scatter plot');
  }

  const colorColumn = configuration.colorBy;
  const sizeColumn = configuration.sizeBy;

  const datasets = createScatterDatasets(
    data,
    xColumn,
    yColumn,
    colorColumn,
    sizeColumn,
  );

  return {
    type: 'scatter' as const,
    title: configuration.title ?? plot.name ?? `${yColumn} vs ${xColumn}`,
    labels: [],
    datasets,
    xAxisTitle: configuration.xAxisTitle ?? xColumn,
    yAxisTitle: configuration.yAxisTitle ?? yColumn,
  };
}
