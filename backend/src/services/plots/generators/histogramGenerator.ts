// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
const DEFAULT_COLOR = 'rgba(75, 192, 192, 0.7)';

interface HistogramResult {
  type: 'bar';
  title: string;
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor: string;
    borderColor: string;
    borderWidth: number;
    barPercentage: number;
    categoryPercentage: number;
  }>;
  xAxisTitle: string;
  yAxisTitle: string;
  indexAxis?: 'x' | 'y';
}

function parsePositiveInt(
  value: string | number | undefined,
  fallback: number
): number {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return !Number.isNaN(parsed) && parsed > 0 ? parsed : fallback;
}

function computeMinMax(
  configuration: any,
  values: number[]
): { minValue: number; maxValue: number } {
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

export default function buildHistogramConfig(
  plot: any,
  data: Record<string, unknown>[]
): HistogramResult {
  const { configuration } = plot;

  if (!configuration.values) {
    throw new Error('No values field specified in configuration');
  }

  const valuesColumn = configuration.values;
  const numberOfBins = parsePositiveInt(configuration.interval, 10);
  const isHorizontal = configuration.histogramStyle === 'HORIZONTAL';

  const numericValues = data
    .map((item) => {
      const value = item[valuesColumn];
      return typeof value === 'number'
        ? value
        : Number.parseFloat(String(value));
    })
    .filter((value) => !Number.isNaN(value));

  if (numericValues.length === 0) {
    throw new Error('No numeric values found for histogram');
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
    new Array(numberOfBins).fill(0) as number[]
  );

  const isRelative = configuration.frequencyType === 'RELATIVE';
  const finalBins = isRelative
    ? bins.map((count) => (count / numericValues.length) * 100)
    : bins;

  const frequencyLabel = isRelative ? 'Relative Frequency (%)' : 'Frequency';

  const labels = binLabels;
  const values = finalBins;

  const dataset = {
    label: `${frequencyLabel} of ${valuesColumn}`,
    data: values,
    backgroundColor: DEFAULT_COLOR,
    borderColor: DEFAULT_COLOR.replace('0.7', '1'),
    borderWidth: 1,
    barPercentage: 1,
    categoryPercentage: 1,
  };

  return {
    type: 'bar' as const,
    title: configuration.title ?? plot.name ?? `Histogram of ${valuesColumn}`,
    labels,
    datasets: [dataset],
    xAxisTitle: isHorizontal
      ? (configuration.yAxisTitle ?? frequencyLabel)
      : (configuration.xAxisTitle ?? valuesColumn),
    yAxisTitle: isHorizontal
      ? (configuration.xAxisTitle ?? valuesColumn)
      : (configuration.yAxisTitle ?? frequencyLabel),
    indexAxis: isHorizontal ? 'y' : 'x',
  };
}
