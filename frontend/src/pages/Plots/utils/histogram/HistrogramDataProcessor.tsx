// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartDataset } from 'chart.js';
import {
  parsePositiveInt,
  extractNumericValues,
  computeMinMax,
  createHistogramBinLabels,
  createHistogramBins,
  applyFrequencyType,
  createHistogramDataset,
  DataRecord,
  HistogramResult as BaseHistogramResult,
} from '@ldt-pv/shared';
import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { DataItem } from '../shared';

export interface HistogramResult extends Omit<BaseHistogramResult, 'datasets'> {
  datasets: ChartDataset<'bar'>[];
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

  const numericValues = extractNumericValues(data as DataRecord[], valuesColumn);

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

  const { minValue, maxValue } = computeMinMax(
    configuration.minValue,
    configuration.maxValue,
    numericValues,
  );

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

  const binLabels = createHistogramBinLabels(minValue, maxValue, numberOfBins);
  const bins = createHistogramBins(filteredValues, minValue, maxValue, numberOfBins);

  const isRelative = configuration.frequencyType === 'RELATIVE';
  const finalBins = applyFrequencyType(bins, filteredValues.length, isRelative);

  const sharedDataset = createHistogramDataset(finalBins, '');

  const labelsToUse = isHorizontal ? [...binLabels].reverse() : binLabels;
  const dataToUse = isHorizontal ? [...finalBins].reverse() : finalBins;

  const dataset: ChartDataset<'bar'> = {
    ...sharedDataset,
    data: dataToUse,
  };

  const result: HistogramResult = {
    type: 'bar' as const,
    title: configuration.title || `Histogram of ${valuesColumn}`,
    labels: labelsToUse,
    datasets: [dataset],
    xAxisTitle: isHorizontal ? configuration.yAxisTitle : configuration.xAxisTitle,
    yAxisTitle: isHorizontal ? configuration.xAxisTitle : configuration.yAxisTitle,
    indexAxis: isHorizontal ? 'y' : 'x',
  };

  return result;
}
