// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Feature, Geometry } from 'geojson';
import {
  GeoProperty,
  isValidGeoJSONGeometry,
  TRANSFORMATION_FAILED_ERROR,
  GeoJsonTransformationResult,
} from './commonGeoJsonUtils.js';

interface NgsiLdAttribute {
  type: string;
  value: unknown;
  unitCode?: string;
  observedAt?: string;
  datasetId?: string;
  instanceId?: string;
  object?: string; // For relationships
  [key: string]: unknown; // Allow other properties
}

export type NgsiLdEntity = {
  '@context'?: string | string[];
  id: string;
  type: string;
  location?: GeoProperty | Geometry;
  hasLocation?: GeoProperty | Geometry;
  'geo:hasGeometry'?: GeoProperty | Geometry;
} & {
  [key: string]:
    | NgsiLdAttribute
    | string
    | number
    | boolean
    | Record<string, unknown>
    | unknown[]
    | null
    | undefined;
};

const INVALID_NGSILD_RESPONSE_ERROR =
  'Invalid NGSI-LD response format. Expected a single entity or an array of entities.';

function extractNgsiLdPropertyValue(
  key: string,
  value: unknown,
  transformationFailedError: string
): unknown {
  if (typeof value === 'object' && value !== null && 'type' in value) {
    const ngsiLdAttr = value as NgsiLdAttribute;
    if (ngsiLdAttr.type === 'Property') {
      if ('value' in ngsiLdAttr) {
        return ngsiLdAttr.value;
      }
      throw new Error(transformationFailedError); // Malformed Property
    }
    if (ngsiLdAttr.type === 'Relationship') {
      if ('object' in ngsiLdAttr) {
        return ngsiLdAttr.object;
      }
      throw new Error(transformationFailedError); // Malformed Relationship
    }
    // For other structured types, include the whole object
    return value;
  }
  return value;
}

export function ngsiLdToGeoJson(
  ngsiLdResponse: NgsiLdEntity | NgsiLdEntity[]
): GeoJsonTransformationResult {
  let entities: NgsiLdEntity[] = [];

  if (Array.isArray(ngsiLdResponse)) {
    entities = ngsiLdResponse;
  } else if (
    typeof ngsiLdResponse === 'object' &&
    ngsiLdResponse !== null &&
    'id' in ngsiLdResponse &&
    'type' in ngsiLdResponse
  ) {
    entities = [ngsiLdResponse];
  } else {
    return { data: null, errors: [INVALID_NGSILD_RESPONSE_ERROR] };
  }

  const extractGeometry = (entity: NgsiLdEntity): Geometry | null => {
    const checkAndExtract = (
      prop: GeoProperty | Geometry | undefined
    ): Geometry | null => {
      if (!prop) return null;
      if (
        (prop as GeoProperty).type === 'GeoProperty' &&
        isValidGeoJSONGeometry((prop as GeoProperty).value)
      ) {
        return (prop as GeoProperty).value;
      }
      if (isValidGeoJSONGeometry(prop)) {
        return prop;
      }
      return null;
    };

    let geometry = checkAndExtract(entity.location);
    if (geometry) return geometry;

    geometry = checkAndExtract(entity.hasLocation);
    if (geometry) return geometry;

    geometry = checkAndExtract(entity['geo:hasGeometry']);
    return geometry;
  };

  try {
    const features: Feature[] = entities.reduce((acc: Feature[], entity) => {
      const geometry = extractGeometry(entity);

      if (!geometry) {
        throw new Error(TRANSFORMATION_FAILED_ERROR);
      }

      const EXCLUDED_KEYS = new Set([
        'id',
        'type',
        '@context',
        'location',
        'hasLocation',
        'geo:hasGeometry',
      ]);

      const properties = Object.entries(entity).reduce(
        (propAcc: Record<string, unknown>, [key, value]) => {
          if (!EXCLUDED_KEYS.has(key)) {
            const extractedValue = extractNgsiLdPropertyValue(
              key,
              value,
              TRANSFORMATION_FAILED_ERROR
            );
            return { ...propAcc, [key]: extractedValue };
          }
          return propAcc;
        },
        {}
      );

      properties.id = entity.id;
      properties.type = entity.type;

      acc.push({
        type: 'Feature',
        geometry,
        properties,
      });
      return acc;
    }, []);
    return { data: { type: 'FeatureCollection', features }, errors: [] };
  } catch {
    return { data: null, errors: [TRANSFORMATION_FAILED_ERROR] };
  }
}
