// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import { getStringValue } from "../../utils.js";
import { DataRecord, DEFAULT_COLORS } from "../core.js";

export interface BarDataset {
  label: string;
  data: number[];
  backgroundColor: string | string[];
  borderColor: string | string[];
  borderWidth: number;
}

export interface AggregatedData {
  categories: string[];
  valuesBySeries: number[][];
}

export function aggregateDataByCategory(
  data: DataRecord[],
  categoryField: string,
  valueFields: string[],
): AggregatedData {
  const aggregationMap = new Map<string, Record<string, number>>();

  data.forEach((item) => {
    const category = getStringValue(item[categoryField]);

    let categoryValues = aggregationMap.get(category);
    if (!categoryValues) {
      const initialValues: Record<string, number> = {};
      valueFields.forEach((field) => {
        initialValues[field] = 0;
      });
      aggregationMap.set(category, initialValues);
      categoryValues = initialValues;
    }

    valueFields.forEach((field) => {
      categoryValues[field] += Number(item[field]) || 0;
    });
  });

  const categories = Array.from(aggregationMap.keys());
  const valuesBySeries = valueFields.map((field) =>
    categories.map((category) => aggregationMap.get(category)?.[field] ?? 0),
  );

  return { categories, valuesBySeries };
}

function getBorderColor(backgroundColor: string): string {
  return backgroundColor.replace("0.7", "1");
}

export function createBarDatasets(
  categories: string[],
  valueFields: string[],
  valuesBySeries: number[][],
): BarDataset[] {
  return valueFields.map((valueKey, idx) => {
    const values = valuesBySeries[idx];

    let backgroundColor: string | string[];
    let borderColor: string | string[];

    if (valueFields.length === 1) {
      backgroundColor = categories.map(
        (_, barIdx) => DEFAULT_COLORS[barIdx % DEFAULT_COLORS.length],
      );
      borderColor = backgroundColor.map((color) => getBorderColor(color));
    } else {
      backgroundColor = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
      borderColor = getBorderColor(backgroundColor);
    }

    return {
      label: valueKey,
      data: values,
      backgroundColor,
      borderColor,
      borderWidth: 1,
    };
  });
}
