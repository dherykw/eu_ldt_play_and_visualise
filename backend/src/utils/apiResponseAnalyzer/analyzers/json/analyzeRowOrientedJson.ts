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

function isArrayOfObjects(payload: unknown): boolean {
  return (
    Array.isArray(payload) &&
    payload.length > 0 &&
    payload.every(
      (item) =>
        typeof item === 'object' && item !== null && !Array.isArray(item)
    )
  );
}

export const analyzeRowOrientedJson: AtomicAnalyzer<unknown> = (
  payload: unknown
): AnalysisResult => {
  if (!isArrayOfObjects(payload)) {
    return { success: false };
  }

  const result: DataTypeResult = {
    specificType: SPECIFIC_TYPES.ROW_ORIENTED_JSON,
    genericType: SUPER_TYPES.JSON_LIKE,
  };
  return { success: true, value: result };
};
