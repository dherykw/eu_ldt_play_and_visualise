// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { SPECIFIC_TYPES } from '../apiResponseAnalyzer/types.js';
import { extractGeoJsonProperties } from './extractGeoJsonProperties.js';
import { fiwareNgsiV2ToGeoJson } from './fiwareNgsiV2ToGeoJson.js';
import { getFeaturesBounds, BoundingBox } from './getFeaturesBounds.js';
import { ngsiLdToGeoJson } from './ngsiLdToGeoJson.js';
import { isValidGeoJSONGeometry } from './commonGeoJsonUtils.js';

type MaybeFeatures = { features?: unknown };

const isValidFeature = (feature: any): boolean => {
  if (!feature || typeof feature !== 'object' || feature.type !== 'Feature') {
    return false;
  }
  return !feature.geometry || isValidGeoJSONGeometry(feature.geometry);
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
    const featuresArr = (data as MaybeFeatures)?.features;

    if (!Array.isArray(featuresArr)) {
      errors.push('Invalid GeoJSON features');
      data = null;
      return { data, properties, errors, bounds };
    }

    const validFeatures = featuresArr.filter(isValidFeature);

    if (featuresArr.length > 0 && validFeatures.length === 0) {
      errors.push('Invalid GeoJSON coordinates format');
      data = null;
      bounds = null;
      return { data, properties, errors, bounds };
    }

    const filteredData = {
      ...(data as any),
      features: validFeatures,
    };
    data = filteredData;

    const extractionResult = extractGeoJsonProperties(filteredData);
    properties.push(...extractionResult.properties);
    errors.push(...extractionResult.errors);
    bounds = getFeaturesBounds(validFeatures);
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

export const handleGeoDataProcessing = (
  specificType:
    | typeof SPECIFIC_TYPES.GEO_JSON
    | typeof SPECIFIC_TYPES.FIWARE_NGSI_V2
    | typeof SPECIFIC_TYPES.NGSI_LD,
  decodedBody: string,
  currentErrors: string[]
) => {
  let data: unknown = null;
  const features: string[] = [];
  let bounds: BoundingBox | null = null;
  const errors: string[] = [...currentErrors];

  if (
    specificType !== SPECIFIC_TYPES.GEO_JSON &&
    specificType !== SPECIFIC_TYPES.FIWARE_NGSI_V2 &&
    specificType !== SPECIFIC_TYPES.NGSI_LD
  ) {
    errors.push(
      `Unsupported geospatial format received: ${specificType}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`
    );
    return { data: null, features: [], errors, bounds: null };
  }

  const {
    data: geoData,
    features: geoFeatures,
    errors: geoErrors,
    bounds: geoBounds,
  } = handleGeoDataType(decodedBody, specificType);
  data = geoData;
  features.push(...geoFeatures);
  errors.push(...geoErrors);
  bounds = geoBounds;

  return { data, features, errors, bounds };
};
