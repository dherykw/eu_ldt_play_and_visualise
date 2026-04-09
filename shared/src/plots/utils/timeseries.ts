// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import { getStringValue } from "../../utils.js";
import { DataRecord, DEFAULT_COLORS } from "../core.js";

const TIMESTAMP_MIN = 1e12;
const TIMESTAMP_MAX = 1e13;

export interface TimeSeriesDataset {
  label: string;
  data: (number | null)[];
  borderColor: string;
  backgroundColor: string;
  borderWidth: number;
  fill: boolean;
  tension: number;
  pointRadius: number;
  pointHoverRadius: number;
}

export function parseCategoriesToDates(
  categories: unknown[],
): (string | Date)[] {
  return categories.map((cat) => {
    const numericValue = Number(cat);
    if (
      !Number.isNaN(numericValue) &&
      numericValue >= TIMESTAMP_MIN &&
      numericValue < TIMESTAMP_MAX
    ) {
      return new Date(numericValue);
    }
    const catString = getStringValue(cat);
    const dateValue = new Date(catString);
    return Number.isNaN(dateValue.getTime()) ? catString : dateValue;
  });
}

export function extractTimeSeriesValues(
  data: DataRecord[],
  valueKey: string,
): (number | null)[] {
  return data.map((item) => {
    const value = item[valueKey];
    if (value === null || value === undefined) return null;
    const numValue = Number(value);
    return Number.isNaN(numValue) ? null : numValue;
  });
}

function getBorderColor(color: string): string {
  return color;
}

function getBackgroundColor(color: string): string {
  return color.replace("1)", "0.1)");
}

export function createTimeSeriesDatasets(
  data: DataRecord[],
  valueFields: string[],
): TimeSeriesDataset[] {
  return valueFields.map((valueKey, idx) => {
    const values = extractTimeSeriesValues(data, valueKey);

    const color = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

    return {
      label: valueKey,
      data: values,
      borderColor: getBorderColor(color),
      backgroundColor: getBackgroundColor(color),
      borderWidth: 2,
      fill: false,
      tension: 0.4,
      pointRadius: 4,
      pointHoverRadius: 6,
    };
  });
}
