import { Feature, FeatureCollection, Geometry } from 'geojson';

export interface GeoJSONFeatureCollection extends FeatureCollection {
  type: 'FeatureCollection';
  features: Feature[];
}

interface FiwareGeoProperty {
  type: 'GeoProperty';
  value: Geometry;
  metadata?: Record<string, unknown>;
}

interface FiwareAttribute {
  type: string;
  value: unknown;
  metadata?: Record<string, unknown>;
}

export type FiwareNgsiV2Entity = {
  id: string;
  type: string;
  location?: FiwareGeoProperty | Geometry;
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

export interface GeoJsonTransformationResult {
  data: GeoJSONFeatureCollection | null;
  errors: string[];
}

const GEOMETRY_TYPES_WITH_COORDINATES = [
  'Point',
  'LineString',
  'Polygon',
  'MultiPoint',
  'MultiLineString',
  'MultiPolygon',
];

function isValidGeoJSONGeometry(obj: unknown): obj is Geometry {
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

const INVALID_NGSIV2_RESPONSE_ERROR =
  'Invalid NGSI-v2 response format. Expected a single entity or an array of entities.';
const TRANSFORMATION_FAILED_ERROR =
  'GeoJSON transformation failed due to one or more invalid entities.';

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
          (entity.location as FiwareGeoProperty).type === 'GeoProperty' &&
          isValidGeoJSONGeometry((entity.location as FiwareGeoProperty).value)
        ) {
          geometry = (entity.location as FiwareGeoProperty).value;
        } else if (isValidGeoJSONGeometry(entity.location)) {
          geometry = entity.location;
        }
      }

      if (!geometry) {
        throw new Error(TRANSFORMATION_FAILED_ERROR);
      }

      const properties = Object.entries(entity).reduce(
        (propAcc: Record<string, unknown>, [key, value]) => {
          if (key !== 'id' && key !== 'type' && key !== 'location') {
            try {
              if (
                typeof value === 'object' &&
                value !== null &&
                'type' in value &&
                'value' in value
              ) {
                return { ...propAcc, [key]: (value as FiwareAttribute).value };
              }
              return { ...propAcc, [key]: value };
            } catch {
              throw new Error(TRANSFORMATION_FAILED_ERROR);
            }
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
