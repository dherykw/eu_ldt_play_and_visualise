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

export interface GeoJsonFeatureExtractionResult {
  features: string[];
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

export function extractGeoJsonFeatures(
  input: GeoJsonFeatureCollection
): GeoJsonFeatureExtractionResult {
  const errors: string[] = [];
  const extractedFeatures = new Set<string>();

  if (
    !input ||
    typeof input !== 'object' ||
    input.type !== 'FeatureCollection' ||
    !Array.isArray(input.features)
  ) {
    errors.push('Invalid GeoJSON FeatureCollection input.');
    return { features: [], errors };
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
          extractedFeatures.add(key);
        }
      });
    } else {
      errors.push('Malformed feature found in GeoJSON FeatureCollection.');
    }
  });

  const sortedFeatures = Array.from(extractedFeatures).sort((a, b) =>
    a.localeCompare(b)
  );

  return { features: sortedFeatures, errors };
}
