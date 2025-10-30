// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataLayerDataType } from '../../types/dataLayer.types.js';
import {
  SPECIFIC_TYPES,
  SUPER_TYPES,
  SuperType,
} from '../apiResponseAnalyzer/types.js';
import { handleGeoDataProcessing } from './handleGeoDataProcessing.js';
import { getGeoJsonToPlot } from './getGeoJsonToPlot.js';
import { GeoJsonFeatureCollection } from './extractGeoJsonProperties.js';
import { getJsonToPlot } from './getJsonToPlot.js';

export const createErrorResponse = (errors: string[]) => ({
  data: null,
  errors,
  properties: [],
  bounds: null,
});

export const generateUnsupportedFormatError = (
  specificType: any,
  type: DataLayerDataType
) => {
  let expectedTypes: string;
  let errorMessagePrefix: string;

  if (type === DataLayerDataType.PLOT) {
    errorMessagePrefix = 'Unsupported plot format received';
    expectedTypes = `${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, ${SPECIFIC_TYPES.NGSI_LD}, ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}, or ${SPECIFIC_TYPES.COLUMNAR_JSON}`;
  } else {
    errorMessagePrefix = 'Unsupported geospatial format received';
    expectedTypes = `${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}`;
  }

  const errorMessage = `${errorMessagePrefix}: ${specificType}. Expected ${expectedTypes}.`;

  return createErrorResponse([errorMessage]);
};

export const decodeResponseBody = (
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

export const handleBaseDataType = (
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

const handleGeoData = (
  specificType: any,
  decodedBody: any,
  type: DataLayerDataType
) => {
  const {
    data,
    features,
    errors: geoErrors,
    bounds,
  } = handleGeoDataProcessing(specificType, decodedBody as string, []);

  if (geoErrors.length > 0) {
    return createErrorResponse(geoErrors);
  }

  if (type === DataLayerDataType.GEO) {
    return { data, errors: [], properties: features, bounds };
  }

  if (type === DataLayerDataType.PLOT) {
    const plotData = getGeoJsonToPlot(data as GeoJsonFeatureCollection).data;
    return { data: plotData, errors: [], properties: features, bounds: null };
  }

  return createErrorResponse([`Unsupported DataLayerDataType: ${type}.`]);
};

export const handleGeoOrPlot = (
  specificType: any,
  decodedBody: string | ArrayBuffer,
  type: DataLayerDataType
) => {
  const supportedGeoTypes = [
    SPECIFIC_TYPES.GEO_JSON,
    SPECIFIC_TYPES.FIWARE_NGSI_V2,
    SPECIFIC_TYPES.NGSI_LD,
  ];

  if (supportedGeoTypes.includes(specificType)) {
    return handleGeoData(specificType, decodedBody, type);
  }

  const supportedPlotTypes = [
    SPECIFIC_TYPES.ROW_ORIENTED_JSON,
    SPECIFIC_TYPES.COLUMNAR_JSON,
  ];

  if (type === DataLayerDataType.PLOT) {
    if (supportedPlotTypes.includes(specificType)) {
      try {
        const { data: plotData, properties } = getJsonToPlot(
          JSON.parse(decodedBody as string)
        );
        return { data: plotData, errors: [], properties, bounds: null };
      } catch (e: any) {
        return createErrorResponse([
          `Failed to parse PLOT JSON: ${e.message}. Specific type: ${specificType}.`,
        ]);
      }
    }
    return generateUnsupportedFormatError(specificType, type);
  }

  return null;
};
