// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  parsePositiveInt,
  extractNumericValues,
  computeMinMax,
  createHistogramBinLabels,
  createHistogramBins,
  applyFrequencyType,
  createHistogramDataset,
  DataRecord,
  HistogramResult,
  HistogramDataset,
} from '@ldt-pv/shared';

export default function buildHistogramConfig(
  plot: any,
  data: DataRecord[],
): HistogramResult<HistogramDataset> {
  const { configuration } = plot;

  if (!configuration.values) {
    throw new Error('No values field specified in configuration');
  }

  const valuesColumn = configuration.values;
  const numberOfBins = parsePositiveInt(configuration.interval, 10);
  const isHorizontal = configuration.histogramStyle === 'HORIZONTAL';

  const numericValues = extractNumericValues(data, valuesColumn);

  if (numericValues.length === 0) {
    throw new Error('No numeric values found for histogram');
  }

  const { minValue, maxValue } = computeMinMax(
    configuration.minValue,
    configuration.maxValue,
    numericValues,
  );

  const binLabels = createHistogramBinLabels(minValue, maxValue, numberOfBins);
  const bins = createHistogramBins(
    numericValues,
    minValue,
    maxValue,
    numberOfBins,
  );

  const isRelative = configuration.frequencyType === 'RELATIVE';
  const finalBins = applyFrequencyType(bins, numericValues.length, isRelative);

  const frequencyLabel = isRelative ? 'Relative Frequency (%)' : 'Frequency';

  const dataset = createHistogramDataset(
    finalBins,
    `${frequencyLabel} of ${valuesColumn}`,
  );

  const result: HistogramResult<HistogramDataset> = {
    type: 'bar' as const,
    title: configuration.title ?? plot.name ?? `Histogram of ${valuesColumn}`,
    labels: binLabels,
    datasets: [dataset],
    xAxisTitle: isHorizontal
      ? configuration.yAxisTitle ?? frequencyLabel
      : configuration.xAxisTitle ?? valuesColumn,
    yAxisTitle: isHorizontal
      ? configuration.xAxisTitle ?? valuesColumn
      : configuration.yAxisTitle ?? frequencyLabel,
    indexAxis: isHorizontal ? 'y' : 'x',
  };

  return result;
}
