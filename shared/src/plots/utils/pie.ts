// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */

import { DEFAULT_COLORS } from "../core.js";

export interface PieDataset {
  label: string;
  data: number[];
  backgroundColor: string[];
  borderColor: string[];
  borderWidth: number;
}

function getBorderColor(backgroundColor: string): string {
  return backgroundColor.replace("0.7", "1");
}

export function createPieDatasets(
  categories: string[],
  valueFields: string[],
  valuesBySeries: number[][],
): PieDataset[] {
  return valueFields.map((valueKey, idx) => {
    const values = valuesBySeries[idx];

    const backgroundColor = categories.map(
      (_, segmentIdx) => DEFAULT_COLORS[segmentIdx % DEFAULT_COLORS.length],
    );
    const borderColor = backgroundColor.map((color) => getBorderColor(color));

    return {
      label: valueKey,
      data: values,
      backgroundColor,
      borderColor,
      borderWidth: 1,
    };
  });
}

export function createLabelsWithPercentages(
  categories: string[],
  dataValues: number[],
): string[] {
  const total = dataValues.reduce((acc, val) => acc + val, 0);

  if (total === 0) {
    return categories.map((category) => `${category} (0.0%)`);
  }

  return categories.map((category, idx) => {
    const value = dataValues[idx];
    const percentage = ((value / total) * 100).toFixed(1);
    return `${category} (${percentage}%)`;
  });
}
