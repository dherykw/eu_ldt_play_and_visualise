// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AtomicAnalyzer,
  SpecializedAnalyzer,
  AnalysisResult,
  DispatchMap,
  RawApiResponse,
} from './types';
import { triageResponse } from './triage.js';

const createPipelineAnalyzer = <T_Payload>(
  analyzers: AtomicAnalyzer<T_Payload>[]
): SpecializedAnalyzer<T_Payload> => {
  return (payload: T_Payload) => {
    const foundResult = analyzers.find((analyzer) => {
      const result = analyzer(payload);
      return result.success;
    });

    if (foundResult) {
      return foundResult(payload);
    }
    return { success: false };
  };
};

export const createBinaryPipelineAnalyzer = (
  analyzers: AtomicAnalyzer<ArrayBuffer>[]
): SpecializedAnalyzer<ArrayBuffer> =>
  createPipelineAnalyzer<ArrayBuffer>(analyzers);

export const createJsonPipelineAnalyzer = (
  analyzers: AtomicAnalyzer<Readonly<Record<string, unknown>>>[]
): SpecializedAnalyzer<Readonly<Record<string, unknown>>> =>
  createPipelineAnalyzer<Readonly<Record<string, unknown>>>(analyzers);

export const createTextPipelineAnalyzer = (
  analyzers: AtomicAnalyzer<string>[]
): SpecializedAnalyzer<string> => createPipelineAnalyzer<string>(analyzers);

export const createOrchestrator = (
  dispatchMap: DispatchMap
): ((response: RawApiResponse) => AnalysisResult) => {
  return (response: RawApiResponse): AnalysisResult => {
    const triageResult = triageResponse(response);
    const { superType, payload } = triageResult;

    const analyzer = dispatchMap[superType];

    return (analyzer as SpecializedAnalyzer<any>)(payload);
  };
};
