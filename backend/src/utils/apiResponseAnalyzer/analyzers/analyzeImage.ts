// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AnalysisResult,
  AtomicAnalyzer,
  SUPER_TYPES,
  CONTENT_TYPES,
} from '../types.js';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export const analyzeImagePng: AtomicAnalyzer<ArrayBuffer> = (
  payload: ArrayBuffer
): AnalysisResult => {
  const uint8Array = new Uint8Array(payload);

  if (uint8Array.length < PNG_SIGNATURE.length) {
    return { success: false };
  }

  const isPng = PNG_SIGNATURE.every(
    (byte, index) => uint8Array[index] === byte
  );

  if (!isPng) {
    return { success: false };
  }

  return {
    success: true,
    value: {
      specificType: CONTENT_TYPES.IMAGE_PNG,
      genericType: SUPER_TYPES.BINARY,
    },
  };
};
