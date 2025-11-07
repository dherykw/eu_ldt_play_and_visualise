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
  processEntityProperties,
} from './commonGeoJsonUtils.js';

interface FiwareAttribute {
  type: string;
  value: unknown;
  metadata?: Record<string, unknown>;
}

export type FiwareNgsiV2Entity = {
  id: string;
  type: string;
  location?: GeoProperty | Geometry;
} & {
  [key: string]:
    | FiwareAttribute
    | string
    | number
    | boolean
    | Record<string, unknown>
    | unknown[]
    | null
    | undefined;
};

const INVALID_NGSIV2_RESPONSE_ERROR =
  'Invalid NGSI-v2 response format. Expected a single entity or an array of entities.';

function extractFiwareV2PropertyValue(key: string, value: unknown): unknown {
  if (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    'value' in value
  ) {
    return (value as FiwareAttribute).value;
  }
  return value;
}

export function fiwareNgsiV2ToGeoJson(
  ngsiV2Response: FiwareNgsiV2Entity | FiwareNgsiV2Entity[]
): GeoJsonTransformationResult {
  let entities: FiwareNgsiV2Entity[] = [];

  if (Array.isArray(ngsiV2Response)) {
    entities = ngsiV2Response;
  } else if (
    typeof ngsiV2Response === 'object' &&
    ngsiV2Response !== null &&
    'id' in ngsiV2Response &&
    'type' in ngsiV2Response
  ) {
    entities = [ngsiV2Response];
  } else {
    return { data: null, errors: [INVALID_NGSIV2_RESPONSE_ERROR] };
  }

  try {
    const features: Feature[] = entities.reduce((acc: Feature[], entity) => {
      let geometry: Geometry | null = null;

      if (entity.location) {
        if (
          (entity.location as GeoProperty).type === 'GeoProperty' &&
          isValidGeoJSONGeometry((entity.location as GeoProperty).value)
        ) {
          geometry = (entity.location as GeoProperty).value;
        } else if (isValidGeoJSONGeometry(entity.location)) {
          geometry = entity.location;
        }
      }

      if (!geometry) {
        throw new Error(TRANSFORMATION_FAILED_ERROR);
      }

      const EXCLUDED_KEYS = new Set(['id', 'type', 'location']);
      const properties = processEntityProperties(
        entity,
        EXCLUDED_KEYS,
        extractFiwareV2PropertyValue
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
