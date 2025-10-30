// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../../../../../src/utils/apiResponseAnalyzer/types';
import { analyzeColumnarJson } from '../../../../../../src/utils/apiResponseAnalyzer/analyzers/json/analyzeColumnarJson';

describe('analyzeColumnarJson', () => {
  it('should return success for a valid columnar JSON payload', () => {
    const payload = {
      id: ['A1', 'A2', 'A3'],
      name: ['Item A', 'Item B', 'Item C'],
      value: [10, 20, 30],
    };
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.COLUMNAR_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid columnar JSON payload with different data types', () => {
    const payload = {
      timestamp: ['2023-01-01', '2023-01-02'],
      event: ['login', 'logout'],
      success: [true, false],
    };
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.COLUMNAR_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return failure if arrays are not of equal length', () => {
    const payload = {
      id: ['A1', 'A2', 'A3'],
      name: ['Item A', 'Item B'],
      value: [10, 20, 30],
    };
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure if any value is not an array', () => {
    const payload = {
      id: ['A1', 'A2'],
      name: 'Item A',
      value: [10, 20],
    };
    const result = analyzeColumnarJson(payload as any); // Type assertion for testing invalid input
    expect(result.success).toBe(false);
  });

  it('should return failure for an empty object', () => {
    const payload = {};
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for an empty array', () => {
    const payload = [] as any; // Type assertion for testing invalid input
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (string)', () => {
    const payload = 'not a json' as any; // Type assertion for testing invalid input
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (number)', () => {
    const payload = 123 as any; // Type assertion for testing invalid input
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a payload with an empty array and other non-empty arrays', () => {
    const payload = {
      id: [],
      name: ['Item A', 'Item B'],
    };
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success for a payload with all empty arrays', () => {
    const payload = {
      id: [],
      name: [],
    };
    const result = analyzeColumnarJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.COLUMNAR_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });
});
