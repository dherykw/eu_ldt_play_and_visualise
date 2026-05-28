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
  type: DataLayerDataType
) => Promise<{
  data: unknown;
  errors: string[];
  properties: string[];
  bounds: BoundingBox | null;
}>;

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
  type: DataLayerDataType
) => {
  if (!body) {
    return createErrorResponse([
      'Received null body from API response. Cannot proceed with analysis.',
    ]);
  }

  const rawApiResponse: RawApiResponse = { body, headers, errors: [] };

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
