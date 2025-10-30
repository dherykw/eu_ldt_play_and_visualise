// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  createBinaryPipelineAnalyzer,
  createJsonPipelineAnalyzer,
  createTextPipelineAnalyzer,
  createOrchestrator,
} from '../../../../src/utils/apiResponseAnalyzer/pipelines';
import {
  AnalysisResult,
  DataTypeResult,
  RawApiResponse,
  SUPER_TYPES,
  SPECIFIC_TYPES,
  CONTENT_TYPES,
} from '../../../../src/utils/apiResponseAnalyzer/types';
import {
  analyzeGenericBinary,
  analyzeGenericJson,
  analyzeGenericPlainText,
} from '../../../../src/utils/apiResponseAnalyzer/analyzers/generic';

describe('Pipeline Composition Functions', () => {
  describe('createBinaryPipelineAnalyzer', () => {
    it('should create a specialized analyzer for binary payloads', () => {
      const pipeline = [analyzeGenericBinary];
      const analyzer = createBinaryPipelineAnalyzer(pipeline);
      const result = analyzer(new ArrayBuffer(0));
      expect(result.success).toBe(true);
    });
  });

  describe('createJsonPipelineAnalyzer', () => {
    it('should create a specialized analyzer for JSON payloads', () => {
      const pipeline = [analyzeGenericJson];
      const analyzer = createJsonPipelineAnalyzer(pipeline);
      const result = analyzer({});
      expect(result.success).toBe(true);
    });
  });

  describe('createTextPipelineAnalyzer', () => {
    it('should return success:false for an empty text payload', () => {
      const pipeline = [analyzeGenericPlainText];
      const analyzer = createTextPipelineAnalyzer(pipeline);
      const result = analyzer('');
      expect(result.success).toBe(false);
    });

    it('should create a specialized analyzer for non-empty text payloads', () => {
      const pipeline = [analyzeGenericPlainText];
      const analyzer = createTextPipelineAnalyzer(pipeline);
      const result = analyzer('hello world');
      expect(result.success).toBe(true);
    });
  });

  describe('createOrchestrator', () => {
    it('should dispatch to the correct analyzer based on triage result', () => {
      const dispatchMap = {
        [SUPER_TYPES.BINARY]: createBinaryPipelineAnalyzer([
          analyzeGenericBinary,
        ]),
        [SUPER_TYPES.JSON_LIKE]: createJsonPipelineAnalyzer([
          analyzeGenericJson,
        ]),
        [SUPER_TYPES.TEXT]: createTextPipelineAnalyzer([
          analyzeGenericPlainText,
        ]),
        [SUPER_TYPES.EMPTY]: () => ({ success: false }) as AnalysisResult,
      };

      const analyze = createOrchestrator(dispatchMap);
      const rawResponse: RawApiResponse = {
        body: new TextEncoder().encode(JSON.stringify({ test: 'data' })).buffer,
        headers: { 'content-type': CONTENT_TYPES.APPLICATION_JSON },
        errors: [],
      };
      const result = analyze(rawResponse);

      expect(result.success).toBe(true);
      expect((result as { value: DataTypeResult }).value.specificType).toBe(
        SPECIFIC_TYPES.GENERIC_JSON
      );
    });

    it('should return success:false for EMPTY superType', () => {
      const dispatchMap = {
        [SUPER_TYPES.BINARY]: createBinaryPipelineAnalyzer([
          analyzeGenericBinary,
        ]),
        [SUPER_TYPES.JSON_LIKE]: createJsonPipelineAnalyzer([
          analyzeGenericJson,
        ]),
        [SUPER_TYPES.TEXT]: createTextPipelineAnalyzer([
          analyzeGenericPlainText,
        ]),
        [SUPER_TYPES.EMPTY]: () => ({ success: false }) as AnalysisResult,
      };

      const analyze = createOrchestrator(dispatchMap);
      const rawResponse: RawApiResponse = {
        body: new ArrayBuffer(0),
        headers: {},
        errors: [],
      };
      const result = analyze(rawResponse);

      expect(result.success).toBe(false);
    });
  });
});
