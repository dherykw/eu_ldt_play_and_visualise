// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */

import { DataRecord } from "../core.js";

const DEFAULT_HISTOGRAM_COLOR = "rgba(75, 192, 192, 0.7)";
const MAX_BINS = 100;

type NumericConfigValue = string | number | undefined;

export interface HistogramDataset {
  label: string;
  data: number[];
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  barPercentage: number;
  categoryPercentage: number;
}

export interface MinMaxRange {
  minValue: number;
  maxValue: number;
}

export function parsePositiveInt(
  value: NumericConfigValue,
  fallback: number,
): number {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (Number.isNaN(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, MAX_BINS);
}

export function extractNumericValues(
  data: DataRecord[],
  columnName: string,
): number[] {
  return data
    .map((item) => {
      const value = item[columnName];
      if (typeof value === "number") return value;
      if (typeof value === "string") return Number.parseFloat(value);
      return Number.NaN;
    })
    .filter((value) => !Number.isNaN(value));
}

export function computeMinMax(
  configMin: NumericConfigValue,
  configMax: NumericConfigValue,
  values: number[],
): MinMaxRange {
  const minData = Math.min(...values);
  const maxData = Math.max(...values);

  const parsedMin = Number.parseFloat(String(configMin ?? ""));
  const parsedMax = Number.parseFloat(String(configMax ?? ""));
  let minValue = Number.isNaN(parsedMin) ? minData : parsedMin;
  let maxValue = Number.isNaN(parsedMax) ? maxData : parsedMax;

  if (minValue >= maxValue) {
    minValue = minData;
    maxValue = maxData;
  }

  return { minValue, maxValue };
}

export function createHistogramBinLabels(
  minValue: number,
  maxValue: number,
  numberOfBins: number,
): string[] {
  const binWidth = (maxValue - minValue) / numberOfBins;

  return Array.from({ length: numberOfBins }, (_, i) => {
    const start = minValue + i * binWidth;
    const end = minValue + (i + 1) * binWidth;
    return `${start.toFixed(2)}-${end.toFixed(2)}`;
  });
}

export function createHistogramBins(
  values: number[],
  minValue: number,
  maxValue: number,
  numberOfBins: number,
): number[] {
  const binWidth = (maxValue - minValue) / numberOfBins;

  return values.reduce(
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
}

export function applyFrequencyType(
  bins: number[],
  totalCount: number,
  isRelative: boolean,
): number[] {
  if (!isRelative) return bins;
  return bins.map((count) => (count / totalCount) * 100);
}

function getBorderColor(backgroundColor: string): string {
  return backgroundColor.replace("0.7", "1");
}

export function createHistogramDataset(
  data: number[],
  label: string,
): HistogramDataset {
  return {
    label,
    data,
    backgroundColor: DEFAULT_HISTOGRAM_COLOR,
    borderColor: getBorderColor(DEFAULT_HISTOGRAM_COLOR),
    borderWidth: 1,
    barPercentage: 1,
    categoryPercentage: 1,
  };
}
