// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  DataTypeResult,
  SUPER_TYPES,
  SPECIFIC_TYPES,
} from '../../../../../src/utils/apiResponseAnalyzer/types';
import {
  analyzeGenericJson,
  analyzeGenericPlainText,
} from '../../../../../src/utils/apiResponseAnalyzer/analyzers/generic';

describe('Generic Analyzers', () => {
  describe('analyzeGenericJson', () => {
    it('should classify as GENERIC_JSON for a valid JSON object payload', () => {
      const payload = { data: 'some json' };
      const result = analyzeGenericJson(payload);

      expect(result.success).toBe(true);
      expect((result as { value: DataTypeResult }).value.specificType).toBe(
        SPECIFIC_TYPES.GENERIC_JSON
      );
      expect((result as { value: DataTypeResult }).value.genericType).toBe(
        SUPER_TYPES.JSON_LIKE
      );
    });

    it('should classify as GENERIC_JSON for a valid JSON array payload', () => {
      const payload = [] as unknown as Readonly<Record<string, unknown>>;
      const result = analyzeGenericJson(payload);

      expect(result.success).toBe(true);
      expect((result as { value: DataTypeResult }).value.specificType).toBe(
        SPECIFIC_TYPES.GENERIC_JSON
      );
      expect((result as { value: DataTypeResult }).value.genericType).toBe(
        SUPER_TYPES.JSON_LIKE
      );
    });

    it('should return success:false for a null payload', () => {
      const payload = null as unknown as Readonly<Record<string, unknown>>;
      const result = analyzeGenericJson(payload);
      expect(result.success).toBe(false);
    });

    it('should return success:false for a string payload', () => {
      const payload = 'not a json object' as unknown as Readonly<
        Record<string, unknown>
      >;
      const result = analyzeGenericJson(payload);
      expect(result.success).toBe(false);
    });

    it('should return success:false for a number payload', () => {
      const payload = 123 as unknown as Readonly<Record<string, unknown>>;
      const result = analyzeGenericJson(payload);
      expect(result.success).toBe(false);
    });
  });

  describe('analyzeGenericPlainText', () => {
    it('should classify as PLAIN_TEXT for a non-empty string payload', () => {
      const payload = 'this is plain text';
      const result = analyzeGenericPlainText(payload);

      expect(result.success).toBe(true);
      expect((result as { value: DataTypeResult }).value.specificType).toBe(
        SPECIFIC_TYPES.PLAIN_TEXT
      );
      expect((result as { value: DataTypeResult }).value.genericType).toBe(
        SUPER_TYPES.TEXT
      );
    });

    it('should return success:false for an empty string payload', () => {
      const payload = '';
      const result = analyzeGenericPlainText(payload);
      expect(result.success).toBe(false);
    });

    it('should return success:false for a null payload', () => {
      const payload = null as unknown as string;
      const result = analyzeGenericPlainText(payload);
      expect(result.success).toBe(false);
    });

    it('should return success:false for an object payload', () => {
      const payload = {} as unknown as string;
      const result = analyzeGenericPlainText(payload);
      expect(result.success).toBe(false);
    });

    it('should return success:false for a number payload', () => {
      const payload = 123 as unknown as string;
      const result = analyzeGenericPlainText(payload);
      expect(result.success).toBe(false);
    });
  });
});
