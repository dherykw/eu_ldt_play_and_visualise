// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { DataItem } from '../shared';

const DEFAULT_COLOR = 'rgba(75, 192, 192, 0.7)';

export interface HistogramResult {
  type: 'bar';
  title: string;
  labels: string[];
  datasets: ChartDataset<'bar'>[];
  xAxisTitle: string;
  yAxisTitle: string;
  indexAxis?: 'x' | 'y';
}

const MAX_BINS = 100;

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  if (Number.isNaN(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, MAX_BINS);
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
      type: 'bar' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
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
      type: 'bar' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
    };
  }

  const { minValue, maxValue } = computeMinMax(configuration, numericValues);

  if (minValue >= maxValue) {
    return {
      type: 'bar' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
    };
  }

  const filteredValues = numericValues.filter((value) => value >= minValue && value <= maxValue);

  if (filteredValues.length === 0) {
    return {
      type: 'bar' as const,
      title: configuration.title || '',
      labels: [],
      datasets: [],
      xAxisTitle: configuration.xAxisTitle || '',
      yAxisTitle: configuration.yAxisTitle || '',
    };
  }

  const binWidth = (maxValue - minValue) / numberOfBins;

  const binLabels: string[] = Array.from({ length: numberOfBins }, (_, i) => {
    const start = minValue + i * binWidth;
    const end = minValue + (i + 1) * binWidth;
    return `${start.toFixed(2)}-${end.toFixed(2)}`;
  });

  const bins: number[] = filteredValues.reduce(
    (acc, value) => {
      let binIndex = Math.floor((value - minValue) / binWidth);
      if (binIndex === numberOfBins) binIndex = numberOfBins - 1;
      if (binIndex >= 0 && binIndex < numberOfBins) {
        acc[binIndex] += 1;
      }
      return acc;
    },
    new Array(numberOfBins).fill(0) as number[],
  );

  const isRelative = configuration.frequencyType === 'RELATIVE';
  const finalBins = isRelative ? bins.map((c) => (c / filteredValues.length) * 100) : bins;

  const dataset: ChartDataset<'bar'> = {
    data: finalBins,
    backgroundColor: DEFAULT_COLOR,
    borderColor: DEFAULT_COLOR.replace('0.7', '1'),
    borderWidth: 1,
    barPercentage: 1,
    categoryPercentage: 1,
  };

  const labelsToUse = isHorizontal ? [...binLabels].reverse() : binLabels;
  const dataToUse = isHorizontal ? [...finalBins].reverse() : finalBins;

  return {
    type: 'bar' as const,
    title: configuration.title || `Histogram of ${valuesColumn}`,
    labels: labelsToUse,
    datasets: [
      {
        ...dataset,
        data: dataToUse,
      },
    ],
    xAxisTitle: isHorizontal ? configuration.yAxisTitle : configuration.xAxisTitle,
    yAxisTitle: isHorizontal ? configuration.xAxisTitle : configuration.yAxisTitle,
    indexAxis: isHorizontal ? 'y' : 'x',
  };
}
