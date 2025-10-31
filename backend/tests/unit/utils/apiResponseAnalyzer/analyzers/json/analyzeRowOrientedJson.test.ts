// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { analyzeRowOrientedJson } from '../../../../../../src/utils/apiResponseAnalyzer/analyzers/json/analyzeRowOrientedJson';
import {
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../../../../../src/utils/apiResponseAnalyzer/types';

describe('analyzeRowOrientedJson', () => {
  it('should return success true and ROW_ORIENTED_JSON for a valid row-oriented JSON', () => {
    const payload = [
      { id: 1, name: 'test1' },
      { id: 2, name: 'test2' },
    ];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.ROW_ORIENTED_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success false for an empty array', () => {
    const payload: unknown[] = [];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for an array of non-objects', () => {
    const payload = [1, 2, 3];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for a non-array payload', () => {
    const payload = { id: 1, name: 'test' };
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for null payload', () => {
    const payload = null;
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for undefined payload', () => {
    const payload = undefined;
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for an array of mixed types (object and non-object)', () => {
    const payload = [{ id: 1, name: 'test1' }, 'not an object'];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for an array containing null', () => {
    const payload = [{ id: 1, name: 'test1' }, null];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for an array containing arrays', () => {
    const payload = [{ id: 1, name: 'test1' }, [1, 2]];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for an array containing non-object primitives', () => {
    const payload = [{ a: 1 }, 2, { b: 3 }];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return success false for an array containing objects that are arrays', () => {
    const payload = [{ a: 1 }, [2, 3], { b: 4 }];
    const result = analyzeRowOrientedJson(payload);
    expect(result.success).toBe(false);
  });
});
