// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { AnalysisResult, AtomicAnalyzer, DataTypeResult } from '../../types.js';

export const analyzeMapStyle: AtomicAnalyzer<
  Readonly<Record<string, unknown>>
> = (payload: Readonly<Record<string, unknown>>): AnalysisResult => {
  if (
    payload &&
    typeof payload.version === 'number' &&
    payload.version === 8 &&
    typeof payload.sources === 'object' &&
    payload.sources !== null &&
    !Array.isArray(payload.sources) &&
    Array.isArray(payload.layers)
  ) {
    const result: DataTypeResult = {
      specificType: 'MAP_STYLE',
      genericType: 'JSON_LIKE',
    };
    return { success: true, value: result };
  }

  return { success: false };
};
