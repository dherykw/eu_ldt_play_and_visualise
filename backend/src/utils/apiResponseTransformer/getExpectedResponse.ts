import {
  RawApiResponse,
  SUPER_TYPES,
  SPECIFIC_TYPES,
  SuperType,
} from '../apiResponseAnalyzer/types.js';
import { SourceType } from '../../types/dataSource.types.js';
import { analyzeResponse } from '../apiResponseAnalyzer/analyzeResponse.js';
import { DataLayerDataType } from '../../types/dataLayer.types.js';
import { extractGeoJsonProperties } from './extractGeoJsonProperties.js';
import { fiwareNgsiV2ToGeoJson } from './fiwareNgsiV2ToGeoJson.js';
import { getFeaturesBounds, BoundingBox } from './getFeaturesBounds.js';
import { ngsiLdToGeoJson } from './ngsiLdToGeoJson.js';

type MaybeFeatures = { features?: unknown };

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

const processGeoJson = (
  decodedBody: string
): {
  data: unknown;
  properties: string[];
  errors: string[];
  bounds: BoundingBox | null;
} => {
  const errors: string[] = [];
  const properties: string[] = [];
  let data: unknown = null;
  let bounds: BoundingBox | null = null;
  try {
    data = JSON.parse(decodedBody);
    const extractionResult = extractGeoJsonProperties(data as any);
    properties.push(...extractionResult.properties);
    errors.push(...extractionResult.errors);
    const featuresArr = (data as MaybeFeatures)?.features;
    if (Array.isArray(featuresArr)) {
      bounds = getFeaturesBounds(featuresArr);
    }
  } catch (e: any) {
    errors.push(
      `Failed to parse GeoJson or extract features: ${e.message}. Specific type: ${SPECIFIC_TYPES.GEO_JSON}.`
    );
  }
  return { data, properties, errors, bounds };
};

function handleTransformationResult(
  transformationResult: any,
  features: string[],
  errors: string[]
): { data: unknown; bounds: BoundingBox | null } {
  let data: unknown = null;
  let bounds: BoundingBox | null = null;
  if (transformationResult.data) {
    data = transformationResult.data;
    const extractionResult = extractGeoJsonProperties(
      transformationResult.data
    );
    features.push(...extractionResult.properties);
    errors.push(...extractionResult.errors);
    if (transformationResult?.data.features) {
      bounds = getFeaturesBounds(transformationResult.data.features);
    }
  }
  return { data, bounds };
}

const processFiwareNgsiV2 = (
  decodedBody: string
): {
  data: unknown;
  features: string[];
  errors: string[];
  bounds: BoundingBox | null;
} => {
  const errors: string[] = [];
  const features: string[] = [];
  let data: unknown = null;
  let bounds: BoundingBox | null = null;
  try {
    const transformationResult = fiwareNgsiV2ToGeoJson(JSON.parse(decodedBody));
    const result = handleTransformationResult(
      transformationResult,
      features,
      errors
    );
    data = result.data;
    bounds = result.bounds;
    errors.push(...transformationResult.errors);
  } catch (e: any) {
    errors.push(
      `Failed to transform FiwareNgsiV2 to GeoJson or extract features: ${e.message}. Specific type: ${SPECIFIC_TYPES.FIWARE_NGSI_V2}.`
    );
  }
  return { data, features, errors, bounds };
};

const processNgsiLd = (
  decodedBody: string
): {
  data: unknown;
  features: string[];
  errors: string[];
  bounds: BoundingBox | null;
} => {
  const errors: string[] = [];
  const features: string[] = [];
  let data: unknown = null;
  let bounds: BoundingBox | null = null;
  try {
    const transformationResult = ngsiLdToGeoJson(JSON.parse(decodedBody));
    const result = handleTransformationResult(
      transformationResult,
      features,
      errors
    );
    data = result.data;
    bounds = result.bounds;
    errors.push(...transformationResult.errors);
  } catch (e: any) {
    errors.push(
      `Failed to transform NgsiLd to GeoJson or extract features: ${e.message}. Specific type: ${SPECIFIC_TYPES.NGSI_LD}.`
    );
  }
  return { data, features, errors, bounds };
};

const handleGeoDataType = (
  decodedBody: string,
  specificType:
    | typeof SPECIFIC_TYPES.GEO_JSON
    | typeof SPECIFIC_TYPES.FIWARE_NGSI_V2
    | typeof SPECIFIC_TYPES.NGSI_LD
): {
  data: unknown;
  features: string[];
  errors: string[];
  bounds: BoundingBox | null;
} => {
  let data: unknown = null;
  const errors: string[] = [];
  const features: string[] = [];
  let bounds: BoundingBox | null = null;

  switch (specificType) {
    case SPECIFIC_TYPES.GEO_JSON: {
      const result = processGeoJson(decodedBody);
      data = result.data;
      features.push(...result.properties);
      errors.push(...result.errors);
      bounds = result.bounds;
      break;
    }
    case SPECIFIC_TYPES.FIWARE_NGSI_V2: {
      const result = processFiwareNgsiV2(decodedBody);
      data = result.data;
      features.push(...result.features);
      errors.push(...result.errors);
      bounds = result.bounds;
      break;
    }
    case SPECIFIC_TYPES.NGSI_LD: {
      const result = processNgsiLd(decodedBody);
      data = result.data;
      features.push(...result.features);
      errors.push(...result.errors);
      bounds = result.bounds;
      break;
    }
    default: {
      errors.push(
        `Unsupported geospatial format received: ${specificType}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`
      );
    }
  }
  return { data, features, errors, bounds };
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
  } else if (type === DataLayerDataType.GEO) {
    if (
      specificType !== SPECIFIC_TYPES.GEO_JSON &&
      specificType !== SPECIFIC_TYPES.FIWARE_NGSI_V2 &&
      specificType !== SPECIFIC_TYPES.NGSI_LD
    ) {
      errors.push(
        `Unsupported geospatial format received: ${specificType}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`
      );
      return { data: null, errors, properties: [], bounds: null };
    }
    const {
      data: geoData,
      features: geoFeatures,
      errors: geoErrors,
      bounds: geoBounds,
    } = handleGeoDataType(decodedBody as string, specificType);
    data = geoData;
    features.push(...geoFeatures);
    errors.push(...geoErrors);
    bounds = geoBounds;
  } else {
    errors.push(`Unsupported DataLayerDataType: ${type}.`);
  }

  return { data, errors, properties: features, bounds };
};
