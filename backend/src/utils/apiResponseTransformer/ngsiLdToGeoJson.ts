import { Feature, FeatureCollection, Geometry } from 'geojson';

export interface GeoJSONFeatureCollection extends FeatureCollection {
  type: 'FeatureCollection';
  features: Feature[];
}

interface NgsiLdGeoProperty {
  type: 'GeoProperty';
  value: Geometry;
  metadata?: Record<string, unknown>;
}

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
  location?: NgsiLdGeoProperty | Geometry;
  hasLocation?: NgsiLdGeoProperty | Geometry;
  'geo:hasGeometry'?: NgsiLdGeoProperty | Geometry;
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

const INVALID_NGSILD_RESPONSE_ERROR =
  'Invalid NGSI-LD response format. Expected a single entity or an array of entities.';
const TRANSFORMATION_FAILED_ERROR =
  'GeoJSON transformation failed due to one or more invalid entities.';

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

  try {
    const features: Feature[] = entities.reduce((acc: Feature[], entity) => {
      let geometry: Geometry | null = null;

      if (entity.location) {
        if (
          (entity.location as NgsiLdGeoProperty).type === 'GeoProperty' &&
          isValidGeoJSONGeometry((entity.location as NgsiLdGeoProperty).value)
        ) {
          geometry = (entity.location as NgsiLdGeoProperty).value;
        } else if (isValidGeoJSONGeometry(entity.location)) {
          geometry = entity.location;
        }
      } else if (entity.hasLocation) {
        if (
          (entity.hasLocation as NgsiLdGeoProperty).type === 'GeoProperty' &&
          isValidGeoJSONGeometry(
            (entity.hasLocation as NgsiLdGeoProperty).value
          )
        ) {
          geometry = (entity.hasLocation as NgsiLdGeoProperty).value;
        } else if (isValidGeoJSONGeometry(entity.hasLocation)) {
          geometry = entity.hasLocation;
        }
      } else if (entity['geo:hasGeometry']) {
        if (
          (entity['geo:hasGeometry'] as NgsiLdGeoProperty).type ===
            'GeoProperty' &&
          isValidGeoJSONGeometry(
            (entity['geo:hasGeometry'] as NgsiLdGeoProperty).value
          )
        ) {
          geometry = (entity['geo:hasGeometry'] as NgsiLdGeoProperty).value;
        } else if (isValidGeoJSONGeometry(entity['geo:hasGeometry'])) {
          geometry = entity['geo:hasGeometry'];
        }
      }

      if (!geometry) {
        throw new Error(TRANSFORMATION_FAILED_ERROR);
      }

      const properties = Object.entries(entity).reduce(
        (propAcc: Record<string, unknown>, [key, value]) => {
          if (
            key !== 'id' &&
            key !== 'type' &&
            key !== '@context' &&
            key !== 'location' &&
            key !== 'hasLocation' &&
            key !== 'geo:hasGeometry'
          ) {
            try {
              if (
                typeof value === 'object' &&
                value !== null &&
                'type' in value
              ) {
                // Handle NGSI-LD structured properties (e.g., Property, Relationship)
                const ngsiLdAttr = value as NgsiLdAttribute;
                if (ngsiLdAttr.type === 'Property') {
                  if ('value' in ngsiLdAttr) {
                    return { ...propAcc, [key]: ngsiLdAttr.value };
                  }
                  throw new Error(TRANSFORMATION_FAILED_ERROR); // Malformed Property
                }
                if (ngsiLdAttr.type === 'Relationship') {
                  if ('object' in ngsiLdAttr) {
                    return { ...propAcc, [key]: ngsiLdAttr.object };
                  }
                  throw new Error(TRANSFORMATION_FAILED_ERROR); // Malformed Relationship
                }
                // For other structured types, include the whole object
                return { ...propAcc, [key]: value };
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
