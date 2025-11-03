// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { DataItem, DEFAULT_COLORS } from '../shared';

export interface HistogramSeriesData {
  type: 'bar';
  name: string;
  x: (string | number)[];
  y: (string | number)[];
  orientation?: 'h' | 'v';
  marker: {
    color: string;
  };
}

interface HistogramResult {
  title: string;
  data: HistogramSeriesData[];
  xAxisTitle: string;
  yAxisTitle: string;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return !Number.isNaN(parsed) && parsed > 0 ? parsed : fallback;
}

function computeMinMax(configuration: ConfigurationModel, values: number[]) {
  const minData = Math.min(...values);
  const maxData = Math.max(...values);

  const parsedMin = Number.parseFloat(configuration.minValue ?? '');
  const parsedMax = Number.parseFloat(configuration.maxValue ?? '');
  let minValue = Number.isNaN(parsedMin) ? minData : parsedMin;
  let maxValue = Number.isNaN(parsedMax) ? maxData : parsedMax;

  if (minValue >= maxValue) {
    minValue = minData;
    maxValue = maxData;
  }

  return { minValue, maxValue };
}

export default function getHistogramChartData(
  configuration: ConfigurationModel,
  data: DataItem[],
): HistogramResult {
  const valuesColumn = configuration.values;
  if (!valuesColumn || data.length === 0) {
    return {
      title: configuration.title || '',
      data: [],
      xAxisTitle: configuration.xAxisTitle,
      yAxisTitle: configuration.yAxisTitle,
    };
  }

  const numberOfBins = parsePositiveInt(configuration.interval, 10);
  const isHorizontal = configuration.histogramStyle === 'HORIZONTAL';

  const numericValues = data
    .map((item) => {
      const value = item[valuesColumn];
      return typeof value === 'number' ? value : Number.parseFloat(String(value));
    })
    .filter((value) => !Number.isNaN(value));

  if (numericValues.length === 0) {
    return {
      title: configuration.title || '',
      data: [],
      xAxisTitle: configuration.xAxisTitle,
      yAxisTitle: configuration.yAxisTitle,
    };
  }

  const { minValue, maxValue } = computeMinMax(configuration, numericValues);
  const binWidth = (maxValue - minValue) / numberOfBins;

  const binLabels: string[] = Array.from({ length: numberOfBins }, (_, i) => {
    const start = minValue + i * binWidth;
    const end = minValue + (i + 1) * binWidth;
    return `${start.toFixed(2)}-${end.toFixed(2)}`;
  });

  const bins: number[] = numericValues.reduce(
    (acc, value) => {
      let binIndex = Math.floor((value - minValue) / binWidth);
      if (binIndex === numberOfBins) binIndex = numberOfBins - 1;
      if (binIndex >= 0 && binIndex < numberOfBins) acc[binIndex] += 1;
      return acc;
    },
    new Array(numberOfBins).fill(0) as number[],
  );

  const isRelative = configuration.frequencyType === 'RELATIVE';
  const finalBins = isRelative ? bins.map((c) => (c / numericValues.length) * 100) : bins;

  const xData = isHorizontal ? finalBins : binLabels;
  const yData = isHorizontal ? binLabels : finalBins;
  const frequencyLabel = isRelative ? 'Relative Frequency (%)' : 'Frequency';

  return {
    title: configuration.title || `Histogram of ${valuesColumn}`,
    data: [
      {
        type: 'bar',
        name: `${frequencyLabel} of ${valuesColumn}`,
        x: xData,
        y: yData,
        orientation: isHorizontal ? 'h' : 'v',
        marker: { color: DEFAULT_COLORS[0] },
      },
    ],
    xAxisTitle: configuration.xAxisTitle || '',
    yAxisTitle: configuration.yAxisTitle || '',
  };
}
