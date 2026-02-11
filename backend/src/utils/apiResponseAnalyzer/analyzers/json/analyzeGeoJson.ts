// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AtomicAnalyzer,
  AnalysisResult,
  DataTypeResult,
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../types.js';

export const analyzeGeoJson: AtomicAnalyzer<
  Readonly<Record<string, unknown>>
> = (payload: Readonly<Record<string, unknown>>): AnalysisResult => {
  if (
    payload &&
    typeof payload === 'object' &&
    payload !== null &&
    typeof payload.type === 'string' &&
    [
      'FeatureCollection',
      'Feature',
      'Point',
      'LineString',
      'Polygon',
      'MultiPoint',
      'MultiLineString',
      'MultiPolygon',
      'GeometryCollection',
    ].includes(payload.type)
  ) {
    const geometryTypes = [
      'Point',
      'LineString',
      'Polygon',
      'MultiPoint',
      'MultiLineString',
      'MultiPolygon',
    ];

    if (geometryTypes.includes(payload.type)) {
      if (!('coordinates' in payload) || !Array.isArray(payload.coordinates)) {
        return { success: false };
      }
    }

    const result: DataTypeResult = {
      specificType: SPECIFIC_TYPES.GEO_JSON,
      genericType: SUPER_TYPES.JSON_LIKE,
    };
    return { success: true, value: result };
  }

  return { success: false };
};
