import {
  RawApiResponse,
  SUPER_TYPES,
  SPECIFIC_TYPES,
  SuperType,
} from '../apiResponseAnalyzer/types.js';
import { SourceType } from '../../types/dataSource.types.js';
import { analyzeResponse } from '../apiResponseAnalyzer/analyzeResponse.js';
import { DataLayerDataType } from '../../types/dataLayer.types.js';
import { BoundingBox } from './getFeaturesBounds.js';
import { handleGeoDataProcessing } from './handleGeoDataProcessing.js';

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

const decodeResponseBody = (
  body: ArrayBuffer,
  genericType: SuperType
): { decodedBody: string | ArrayBuffer | null; errors: string[] } => {
  try {
    if (genericType === SUPER_TYPES.BINARY) {
      return { decodedBody: body, errors: [] };
    }
    return { decodedBody: new TextDecoder().decode(body), errors: [] };
  } catch (e: any) {
    return {
      decodedBody: null,
      errors: [`Failed to decode API response body: ${e.message}`],
    };
  }
};

const handleBaseDataType = (
  decodedBody: string,
  specificType: typeof SPECIFIC_TYPES.MAP_STYLE
): { data: unknown; errors: string[] } => {
  const errors: string[] = [];
  let data: unknown = null;

  if (specificType === SPECIFIC_TYPES.MAP_STYLE) {
    try {
      data = JSON.parse(decodedBody);
    } catch (e: any) {
      errors.push(
        `Failed to parse MapStyle JSON: ${e.message}. Specific type: ${specificType}.`
      );
    }
  } else {
    errors.push(
      `Unsupported data type for BASE layer: ${specificType}. Expected ${SPECIFIC_TYPES.MAP_STYLE}.`
    );
  }
  return { data, errors };
};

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

export const getExpectedResponse: IGetExpectedResponse = async (
  body: ArrayBuffer | null,
  headers: Record<string, string>,
  type: DataLayerDataType,
  sourceType: SourceType
) => {
  let data: unknown = null;
  const errors: string[] = [];
  const features: string[] = [];
  let bounds: BoundingBox | null = null;

  if (!body) {
    errors.push(
      'Received null body from API response. Cannot proceed with analysis.'
    );
    return { data: null, errors, properties: [], bounds: null };
  }

  const rawApiResponse = getRawApiResponse(body, headers, sourceType);
  if (rawApiResponse.errors.length > 0) {
    errors.push(...rawApiResponse.errors);
    return { data: null, errors, properties: [], bounds: null };
  }

  const analysisResult = analyzeResponse(rawApiResponse);

  if (!analysisResult.success) {
    errors.push(`Failed to analyze API response type.`);
    return { data: null, errors, properties: [], bounds: null };
  }

  const { specificType, genericType } = analysisResult.value;

  if (genericType === 'NONE') {
    errors.push('Failed to determine generic type from API response.');
    return { data: null, errors, properties: [], bounds: null };
  }

  const { decodedBody, errors: decodeErrors } = decodeResponseBody(
    rawApiResponse.body,
    genericType
  );
  if (decodeErrors.length > 0) {
    errors.push(...decodeErrors);
    return { data: null, errors, properties: [], bounds: null };
  }
  if (decodedBody === null) {
    errors.push('Decoded body is null, cannot proceed.');
    return { data: null, errors, properties: [], bounds: null };
  }

  if (type === DataLayerDataType.BASE) {
    if (specificType !== SPECIFIC_TYPES.MAP_STYLE) {
      errors.push(
        `Unsupported data type for BASE layer: ${specificType}. Expected ${SPECIFIC_TYPES.MAP_STYLE}.`
      );
      return { data: null, errors, properties: [], bounds: null };
    }
    const { data: baseData, errors: baseErrors } = handleBaseDataType(
      decodedBody as string,
      specificType
    );
    data = baseData;
    errors.push(...baseErrors);
    return { data, errors, properties: [], bounds: null };
  }

  if (type === DataLayerDataType.GEO) {
    if (
      specificType === SPECIFIC_TYPES.GEO_JSON ||
      specificType === SPECIFIC_TYPES.FIWARE_NGSI_V2 ||
      specificType === SPECIFIC_TYPES.NGSI_LD
    ) {
      const geoProcessingResult = handleGeoDataProcessing(
        specificType,
        decodedBody as string,
        errors
      );
      data = geoProcessingResult.data;
      features.push(...geoProcessingResult.features);
      errors.push(...geoProcessingResult.errors);
      bounds = geoProcessingResult.bounds;
    } else {
      errors.push(
        `Unsupported geospatial format received: ${specificType}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`
      );
    }
    return { data, errors, properties: features, bounds };
  }

  errors.push(`Unsupported DataLayerDataType: ${type}.`);
  return { data: null, errors, properties: [], bounds: null };
};
