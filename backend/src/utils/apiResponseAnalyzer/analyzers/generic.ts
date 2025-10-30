// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AnalysisResult,
  AtomicAnalyzer,
  SuperType,
  SUPER_TYPES,
  SPECIFIC_TYPES,
} from '../types.js';

const createSuccessResult = (
  specificType: string,
  genericType: SuperType
): AnalysisResult => ({
  success: true,
  value: { specificType, genericType },
});

export const analyzeGenericBinary: AtomicAnalyzer<ArrayBuffer> = (
  // eslint-disable-next-line no-unused-vars
  _payload: ArrayBuffer
): AnalysisResult => {
  return createSuccessResult(
    SPECIFIC_TYPES.APPLICATION_OCTET_STREAM,
    SUPER_TYPES.BINARY
  );
};

export const analyzeGenericJson: AtomicAnalyzer<
  Readonly<Record<string, unknown>>
> = (payload: Readonly<Record<string, unknown>>): AnalysisResult => {
  if (typeof payload === 'object' && payload !== null) {
    return createSuccessResult(
      SPECIFIC_TYPES.GENERIC_JSON,
      SUPER_TYPES.JSON_LIKE
    );
  }
  return { success: false };
};

export const analyzeGenericPlainText: AtomicAnalyzer<string> = (
  payload: string
): AnalysisResult => {
  if (typeof payload === 'string' && payload.length > 0) {
    return createSuccessResult(SPECIFIC_TYPES.PLAIN_TEXT, SUPER_TYPES.TEXT);
  }
  return { success: false };
};
