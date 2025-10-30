// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AtomicAnalyzer,
  AnalysisResult,
  DataTypeResult,
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../types.js';

export const analyzeColumnarJson: AtomicAnalyzer<
  Readonly<Record<string, unknown>>
> = (payload: Readonly<Record<string, unknown>>): AnalysisResult => {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return { success: false };
  }

  const keys = Object.keys(payload);
  if (keys.length === 0) {
    return { success: false };
  }

  const firstKey = keys[0];
  const firstValue = payload[firstKey];

  if (!Array.isArray(firstValue)) {
    return { success: false };
  }

  const firstArrayLength = firstValue.length;

  const allArraysHaveEqualLength = keys.every((key) => {
    const value = payload[key];
    return Array.isArray(value) && value.length === firstArrayLength;
  });

  if (!allArraysHaveEqualLength) {
    return { success: false };
  }

  const result: DataTypeResult = {
    specificType: SPECIFIC_TYPES.COLUMNAR_JSON,
    genericType: SUPER_TYPES.JSON_LIKE,
  };
  return { success: true, value: result };
};
