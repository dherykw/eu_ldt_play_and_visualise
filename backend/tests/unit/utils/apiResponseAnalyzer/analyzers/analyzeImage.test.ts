// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { analyzeImagePng } from '../../../../../src/utils/apiResponseAnalyzer/analyzers/analyzeImage';
import {
  CONTENT_TYPES,
  SUPER_TYPES,
} from '../../../../../src/utils/apiResponseAnalyzer/types';

describe('analyzeImagePng', () => {
  const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

  it('should return success true for a valid PNG image payload', () => {
    const payload = new Uint8Array([...PNG_SIGNATURE, 0x01, 0x02, 0x03]).buffer;
    const result = analyzeImagePng(payload);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(CONTENT_TYPES.IMAGE_PNG);
      expect(result.value.genericType).toBe(SUPER_TYPES.BINARY);
    }
  });

  it('should return success false for a payload that is too short', () => {
    const payload = new Uint8Array([0x89, 0x50, 0x4e]).buffer;
    const result = analyzeImagePng(payload);

    expect(result.success).toBe(false);
  });

  it('should return success false for a payload with an incorrect PNG signature', () => {
    const payload = new Uint8Array([
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    ]).buffer;
    const result = analyzeImagePng(payload);

    expect(result.success).toBe(false);
  });

  it('should return success false for an empty payload', () => {
    const payload = new Uint8Array([]).buffer;
    const result = analyzeImagePng(payload);

    expect(result.success).toBe(false);
  });

  it('should return success true for a payload with only the PNG signature', () => {
    const payload = new Uint8Array(PNG_SIGNATURE).buffer;
    const result = analyzeImagePng(payload);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(CONTENT_TYPES.IMAGE_PNG);
      expect(result.value.genericType).toBe(SUPER_TYPES.BINARY);
    }
  });
});
