// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AnalysisResult,
  DispatchMap,
  AtomicAnalyzer,
  SUPER_TYPES,
} from './types.js';
import {
  createBinaryPipelineAnalyzer,
  createJsonPipelineAnalyzer,
  createTextPipelineAnalyzer,
  createOrchestrator,
} from './pipelines.js';
import {
  analyzeGenericBinary,
  analyzeGenericJson,
  analyzeGenericPlainText,
} from './analyzers/generic.js';

import { analyzeImagePng } from './analyzers/analyzeImage.js';

import {
  analyzeMapStyle,
  analyzeNgsiLd,
  analyzeTileJson,
  analyzeGeoJson,
  analyzeFiwareNgsiV2,
  analyzeColumnarJson,
  analyzeRowOrientedJson,
} from './analyzers/json/index.js';

const analyzeEmpty: AtomicAnalyzer<ArrayBuffer> = (
  // eslint-disable-next-line no-unused-vars
  _payload: ArrayBuffer
): AnalysisResult => {
  return {
    success: true,
    value: {
      specificType: 'EMPTY',
      genericType: SUPER_TYPES.EMPTY,
    },
  };
};

const binaryAnalyzerPipeline = [analyzeImagePng, analyzeGenericBinary];
const jsonAnalyzerPipeline = [
  analyzeMapStyle,
  analyzeNgsiLd,
  analyzeTileJson,
  analyzeGeoJson,
  analyzeFiwareNgsiV2,
  analyzeColumnarJson,
  analyzeRowOrientedJson,
  analyzeGenericJson,
];
const textAnalyzerPipeline = [analyzeGenericPlainText];

const binaryAnalyzer = createBinaryPipelineAnalyzer(binaryAnalyzerPipeline);
const jsonAnalyzer = createJsonPipelineAnalyzer(jsonAnalyzerPipeline);
const textAnalyzer = createTextPipelineAnalyzer(textAnalyzerPipeline);

const dispatchMap: DispatchMap = {
  [SUPER_TYPES.BINARY]: binaryAnalyzer,
  [SUPER_TYPES.JSON_LIKE]: jsonAnalyzer,
  [SUPER_TYPES.TEXT]: textAnalyzer,
  [SUPER_TYPES.EMPTY]: analyzeEmpty,
};

export const analyzeResponse = createOrchestrator(dispatchMap);
