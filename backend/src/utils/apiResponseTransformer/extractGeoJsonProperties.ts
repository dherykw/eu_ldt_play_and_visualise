export interface GeoJsonGeometry {
  type: string;
  coordinates?: any;
  geometries?: GeoJsonGeometry[];
}

export interface GeoJsonFeature {
  type: 'Feature';
  geometry: GeoJsonGeometry;
  properties: { [key: string]: any };
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

export interface GeoJsonPropertiesExtractionResult {
  properties: string[];
  errors: string[];
}

const GEOSPATIAL_PROPERTY_NAMES = new Set([
  'geometry',
  'coordinates',
  'bbox',
  'geometries',
  'location',
  'geo:json',
  'hasLocation',
  'geo:hasGeometry',
]);

export function extractGeoJsonProperties(
  input: GeoJsonFeatureCollection
): GeoJsonPropertiesExtractionResult {
  const errors: string[] = [];
  const extractedProperties = new Set<string>();

  if (
    !input ||
    typeof input !== 'object' ||
    input.type !== 'FeatureCollection' ||
    !Array.isArray(input.features)
  ) {
    errors.push('Invalid GeoJSON FeatureCollection input.');
    return { properties: [], errors };
  }

  input.features.forEach((feature) => {
    if (
      feature &&
      typeof feature === 'object' &&
      feature.type === 'Feature' &&
      feature.properties
    ) {
      Object.keys(feature.properties).forEach((key) => {
        if (!GEOSPATIAL_PROPERTY_NAMES.has(key)) {
          extractedProperties.add(key);
        }
      });
    } else {
      errors.push('Malformed feature found in GeoJSON FeatureCollection.');
    }
  });

  const sortedProperties = Array.from(extractedProperties).sort((a, b) =>
    a.localeCompare(b)
  );

  return { properties: sortedProperties, errors };
}
