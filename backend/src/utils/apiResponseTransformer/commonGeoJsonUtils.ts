// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Feature, FeatureCollection, Geometry } from 'geojson';

export interface GeoJSONFeatureCollection extends FeatureCollection {
  type: 'FeatureCollection';
  features: Feature[];
}

export interface GeoJsonTransformationResult {
  data: GeoJSONFeatureCollection | null;
  errors: string[];
}

export interface GeoProperty {
  type: 'GeoProperty';
  value: Geometry;
  metadata?: Record<string, unknown>;
}

export const GEOMETRY_TYPES_WITH_COORDINATES = [
  'Point',
  'LineString',
  'Polygon',
  'MultiPoint',
  'MultiLineString',
  'MultiPolygon',
];

export const TRANSFORMATION_FAILED_ERROR =
  'GeoJSON transformation failed due to one or more invalid entities.';

export function isValidGeoJSONGeometry(obj: unknown): obj is Geometry {
  if (typeof obj !== 'object' || obj === null || !('type' in obj)) {
    return false;
  }
  const geometry = obj as Geometry;

  if (GEOMETRY_TYPES_WITH_COORDINATES.includes(geometry.type)) {
    if (!('coordinates' in geometry) || !Array.isArray(geometry.coordinates)) {
      return false;
    }

    const areAllNumbers = (arr: unknown[]): boolean => {
      return arr.every((item) => {
        if (typeof item === 'number') {
          return true;
        }
        if (Array.isArray(item)) {
          return areAllNumbers(item);
        }
        return false;
      });
    };

    return areAllNumbers(geometry.coordinates);
  }

  if (geometry.type === 'GeometryCollection') {
    if (!('geometries' in geometry) || !Array.isArray(geometry.geometries)) {
      return false;
    }
    return geometry.geometries.every(isValidGeoJSONGeometry);
  }

  return false;
}

export function flattenObject(obj: any, prefix = ''): { [key: string]: any } {
  return Object.keys(obj).reduce((acc: { [key: string]: any }, k: string) => {
    const pre = prefix.length ? `${prefix}.` : '';
    if (
      typeof obj[k] === 'object' &&
      obj[k] !== null &&
      !Array.isArray(obj[k])
    ) {
      Object.assign(acc, flattenObject(obj[k], pre + k));
    } else {
      acc[pre + k] = obj[k];
    }
    return acc;
  }, {});
}

export function processEntityProperties<T extends Record<string, unknown>>(
  entity: T,
  excludedKeys: Set<string>,
  valueExtractor: (key: string, value: unknown) => unknown
): Record<string, unknown> {
  return Object.entries(entity).reduce(
    (propAcc: Record<string, unknown>, [key, value]) => {
      if (!excludedKeys.has(key)) {
        const extractedValue = valueExtractor(key, value);
        if (
          typeof extractedValue === 'object' &&
          extractedValue !== null &&
          !Array.isArray(extractedValue)
        ) {
          const flattened = flattenObject(extractedValue, key);
          return {
            ...propAcc,
            ...flattened,
          };
        }
        return { ...propAcc, [key]: extractedValue };
      }
      return propAcc;
    },
    {}
  );
}
