// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import {
  createScatterDatasets,
  DataRecord,
  ScatterDataset as SharedScatterDataset,
} from '@ldt-pv/shared';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { DataItem } from '../shared';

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

  const colorColumn = configuration.colorBy;
  const sizeColumn = configuration.sizeBy;

  const sharedDatasets = createScatterDatasets(
    data as DataRecord[],
    xColumn,
    yColumn,
    colorColumn,
    sizeColumn,
  );

  const datasets = sharedDatasets.map((dataset: SharedScatterDataset) => ({
    ...dataset,
    label: colorColumn ? dataset.label : '',
  })) as ScatterDataset[];

  return {
    type: 'scatter' as const,
    title: configuration.title || `${yColumn} vs ${xColumn}`,
    labels: [],
    datasets,
    xAxisTitle: configuration.xAxisTitle,
    yAxisTitle: configuration.yAxisTitle,
  };
}
