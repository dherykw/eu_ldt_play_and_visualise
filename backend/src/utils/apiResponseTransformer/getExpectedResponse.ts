// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  RawApiResponse,
  SPECIFIC_TYPES,
} from '../apiResponseAnalyzer/types.js';
import { SourceType } from '../../types/dataSource.types.js';
import { analyzeResponse } from '../apiResponseAnalyzer/analyzeResponse.js';
import { DataLayerDataType } from '../../types/dataLayer.types.js';
import { BoundingBox } from './getFeaturesBounds.js';
import {
  createErrorResponse,
  decodeResponseBody,
  generateUnsupportedFormatError,
  handleBaseDataType,
  handleGeoOrPlot,
} from './getExpectedResponse.utils.js';

export type IGetExpectedResponse = (
  body: ArrayBuffer | null,
  headers: Record<string, string>,
  type: DataLayerDataType,
  sourceType: SourceType
) => Promise<{
  data: unknown;
  errors: string[];
  properties: string[];
  bounds: BoundingBox | null;
}>;

export const getRawApiResponse = (
  body: ArrayBuffer,
  headers: Record<string, string>,
  sourceType: SourceType
): RawApiResponse => {
  const errors: string[] = [];
  let processedBody: ArrayBuffer = body;

  if (sourceType === SourceType.EU_LDT_USE_CASES_SCENARIOS) {
    try {
      const decodedBody = new TextDecoder().decode(body);
      const parsedBody = JSON.parse(decodedBody);
      const predictionOutput = parsedBody?.inferenceResponse?.outputs?.find(
        (output: any) => output.name === 'predictions'
      );

      if (
        predictionOutput &&
        Array.isArray(predictionOutput.data) &&
        predictionOutput.data.length > 0
      ) {
        const dataString = predictionOutput.data[0];
        processedBody = new TextEncoder().encode(dataString).buffer;
      } else {
        errors.push(
          'Invalid EU_LDT_USE_CASES_SCENARIOS response format: missing predictions output or data.'
        );
      }
    } catch (e: any) {
      errors.push(
        `Failed to parse EU_LDT_USE_CASES_SCENARIOS body: ${e.message}`
      );
    }
  }

  return { body: processedBody, headers, errors };
};

const handleDataLayerDataType = (
  specificType: any,
  decodedBody: string | ArrayBuffer,
  type: DataLayerDataType
) => {
  if (type !== DataLayerDataType.GEO && type !== DataLayerDataType.PLOT) {
    return createErrorResponse([`Unsupported DataLayerDataType: ${type}.`]);
  }

  const result = handleGeoOrPlot(specificType, decodedBody, type);

  if (result !== null) {
    return result;
  }

  return generateUnsupportedFormatError(specificType, type);
};

export const getExpectedResponse: IGetExpectedResponse = async (
  body: ArrayBuffer | null,
  headers: Record<string, string>,
  type: DataLayerDataType,
  sourceType: SourceType
) => {
  if (!body) {
    return createErrorResponse([
      'Received null body from API response. Cannot proceed with analysis.',
    ]);
  }

  const rawApiResponse = getRawApiResponse(body, headers, sourceType);
  if (rawApiResponse.errors.length > 0) {
    return createErrorResponse(rawApiResponse.errors);
  }

  const analysisResult = analyzeResponse(rawApiResponse);
  if (!analysisResult.success) {
    return createErrorResponse(['Failed to analyze API response type.']);
  }

  const { specificType, genericType } = analysisResult.value;
  if (genericType === 'NONE') {
    return createErrorResponse([
      'Failed to determine generic type from API response.',
    ]);
  }

  const { decodedBody, errors: decodeErrors } = decodeResponseBody(
    rawApiResponse.body,
    genericType
  );
  if (decodeErrors.length > 0) {
    return createErrorResponse(decodeErrors);
  }
  if (decodedBody === null) {
    return createErrorResponse(['Decoded body is null, cannot proceed.']);
  }

  if (type === DataLayerDataType.BASE) {
    if (specificType !== SPECIFIC_TYPES.MAP_STYLE) {
      return createErrorResponse([
        `Unsupported data type for BASE layer: ${specificType}. Expected ${SPECIFIC_TYPES.MAP_STYLE}.`,
      ]);
    }
    const { data, errors: baseErrors } = handleBaseDataType(
      decodedBody as string,
      specificType
    );
    return { data, errors: baseErrors, properties: [], bounds: null };
  }

  return handleDataLayerDataType(specificType, decodedBody, type);
};
