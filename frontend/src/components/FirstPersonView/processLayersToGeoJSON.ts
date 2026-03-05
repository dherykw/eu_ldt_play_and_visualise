// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Javier Serra Campos
 */
import { LayerConfig, MapSource } from '../Maps/maps.interfaces';
import { GeographicalBoundary } from '../../models/municipalities.model';
import { getFeatureColor } from '../../utils/getFeatureColor';

const UNIT_MULTIPLIERS: Record<string, number> = {
  M: 1,
  DM: 0.1,
  CM: 0.01,
  MM: 0.001,
};

const DEFAULT_CIRCLE_RADIUS = 5;
const DEFAULT_TEXT_SIZE = 32;

const isCoordWithinBoundary = (
  coord: GeoJSON.Position,
  boundary: GeographicalBoundary,
): boolean => {
  if (!Array.isArray(coord) || coord.length < 2) return false;
  const lon = Number(coord[0]);
  const lat = Number(coord[1]);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return false;
  return (
    lon >= boundary.minLongitude &&
    lon <= boundary.maxLongitude &&
    lat >= boundary.minLatitude &&
    lat <= boundary.maxLatitude
  );
};

const featureIntersectsBoundary = (
  feature: GeoJSON.Feature,
  boundary: GeographicalBoundary,
): boolean => {
  const geom = feature.geometry;
  if (!geom) return false;

  const isPosition = (value: unknown): value is GeoJSON.Position =>
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number';

  const walk = (coords: unknown): boolean => {
    if (!coords) return false;
    if (isPosition(coords)) {
      return isCoordWithinBoundary(coords, boundary);
    }
    if (Array.isArray(coords)) {
      for (const c of coords) {
        if (walk(c)) return true;
      }
    }
    return false;
  };

  const walkGeometry = (geometry: GeoJSON.Geometry): boolean => {
    if (geometry.type === 'GeometryCollection') {
      return geometry.geometries?.some((g) => walkGeometry(g)) ?? false;
    }
    if (!('coordinates' in geometry)) return false;
    return walk(geometry.coordinates);
  };

  return walkGeometry(geom);
};

const filterFeatureCollectionByBoundary = (
  collection: GeoJSON.FeatureCollection,
  boundary?: GeographicalBoundary,
): GeoJSON.FeatureCollection | null => {
  if (!collection || !boundary) return collection;

  const filtered = collection.features.filter((feature) =>
    featureIntersectsBoundary(feature, boundary),
  );
  if (filtered.length === 0) return null;
  return { ...collection, features: filtered };
};

const isLayerVisible = (layer: LayerConfig): boolean => {
  const visibility = layer.configuration.visibility;

  if (typeof visibility === 'boolean') return visibility;
  if (visibility === undefined) return true;
  const vis = visibility.toLowerCase?.() ?? '';
  return vis !== 'false' && vis !== 'none';
};

const isFillExtrusionLayer = (layer: LayerConfig): boolean =>
  layer.configuration.type === 'fill-extrusion';

const isCircleLayer = (layer: LayerConfig): boolean => layer.configuration.type === 'circle';
const isTextLayer = (layer: LayerConfig): boolean => layer.configuration.type === 'symbol';

const isValidGeoJSONSource = (source: MapSource | undefined): boolean => {
  return Boolean(source?.type === 'geojson' && source.data);
};

const deduplicateSources = (sources: MapSource[]): MapSource[] => {
  const seen = new Set<string>();
  return sources.filter((source) => {
    if (seen.has(source.id)) return false;
    seen.add(source.id);
    return true;
  });
};

const parseFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value !== 'string') return undefined;

  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const getHeightValue = (
  feature: GeoJSON.Feature,
  heightFieldOrValue: string | number | undefined,
): number | undefined => {
  const fixedHeight = parseFiniteNumber(heightFieldOrValue);
  if (fixedHeight !== undefined) return fixedHeight;

  if (typeof heightFieldOrValue !== 'string') return undefined;
  const fieldName = heightFieldOrValue.trim();
  if (fieldName.length === 0) return undefined;

  const value = feature.properties?.[fieldName];
  return parseFiniteNumber(value);
};

const calculateConvertedHeight = (
  heightValue: number | undefined,
  unit: string,
): number | undefined => {
  if (heightValue === undefined) return undefined;
  const normalizedUnit = String(unit).toUpperCase();
  const multiplier = UNIT_MULTIPLIERS[normalizedUnit] || 1;
  return heightValue * multiplier;
};

const processExtrusionFeature = (
  feature: GeoJSON.Feature,
  layer: LayerConfig,
): GeoJSON.Feature | null => {
  const { height: heightFieldOrValue, color, unit } = layer.configuration;

  if (!feature.geometry) return null;

  const heightValue = getHeightValue(feature, heightFieldOrValue);
  const convertedHeight = calculateConvertedHeight(heightValue, unit);

  if (convertedHeight === undefined) return null;

  return {
    type: 'Feature',
    geometry: feature.geometry,
    properties: {
      ...(feature.properties ?? {}),
      vr_height: convertedHeight,
      vr_color: getFeatureColor(color, feature.properties ?? {}),
    },
  };
};

const processCircleFeature = (
  feature: GeoJSON.Feature,
  layer: LayerConfig,
): GeoJSON.Feature | null => {
  const { color, radius } = layer.configuration;

  if (!feature.geometry) return null;

  const geometryType = feature.geometry.type;
  if (geometryType !== 'Point' && geometryType !== 'MultiPoint') return null;

  const parsedRadius = Number.parseFloat(radius);
  const resolvedRadius = Number.isNaN(parsedRadius) ? DEFAULT_CIRCLE_RADIUS : parsedRadius;

  return {
    type: 'Feature',
    geometry: feature.geometry,
    properties: {
      ...(feature.properties ?? {}),
      vr_radius: resolvedRadius,
      vr_color: getFeatureColor(color, feature.properties ?? {}),
    },
  };
};

const processTextFeature = (
  feature: GeoJSON.Feature,
  layer: LayerConfig,
): GeoJSON.Feature | null => {
  const { color, propField } = layer.configuration;

  if (!feature.geometry) return null;

  const geometryType = feature.geometry.type;
  if (geometryType !== 'Point' && geometryType !== 'MultiPoint') return null;

  const rawText = propField ? feature.properties?.[propField] : undefined;
  const textValue = typeof rawText === 'string' || typeof rawText === 'number' ? rawText : null;
  if (!textValue) return null;

  return {
    type: 'Feature',
    geometry: feature.geometry,
    properties: {
      ...(feature.properties ?? {}),
      vr_text: String(textValue),
      vr_text_size: DEFAULT_TEXT_SIZE,
      vr_color: getFeatureColor(color, feature.properties ?? {}),
    },
  };
};

const processSource = (layer: LayerConfig, source: MapSource): GeoJSON.Feature[] => {
  const sourceData = source.data as GeoJSON.FeatureCollection;

  if (isFillExtrusionLayer(layer)) {
    return sourceData.features
      .map((feature) => processExtrusionFeature(feature, layer))
      .filter((feature): feature is GeoJSON.Feature => feature !== null);
  }

  if (isCircleLayer(layer)) {
    return sourceData.features
      .map((feature) => processCircleFeature(feature, layer))
      .filter((feature): feature is GeoJSON.Feature => feature !== null);
  }

  if (isTextLayer(layer)) {
    const processed = sourceData.features
      .map((feature) => processTextFeature(feature, layer))
      .filter((feature): feature is GeoJSON.Feature => feature !== null);

    return processed;
  }

  return [];
};

export function processLayersToGeoJSON(
  layers: LayerConfig[],
  sources: MapSource[],
  boundary?: GeographicalBoundary,
): GeoJSON.FeatureCollection | null {
  const uniqueSources = deduplicateSources(sources);

  const layerCounts: Record<string, number> = {};

  const features = layers.filter(isLayerVisible).flatMap((layer) => {
    const source = uniqueSources.find((s) => s.id === layer.id);
    if (!isValidGeoJSONSource(source)) return [];

    const processed = processSource(layer, source!);
    const filtered = boundary
      ? processed.filter((feature) => featureIntersectsBoundary(feature, boundary))
      : processed;

    layerCounts[layer.id] = filtered.length;
    return filtered;
  });

  if (features.length === 0) return null;

  const collection: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features,
  };

  return collection;
}

export const filterGeoJSONByBoundary = filterFeatureCollectionByBoundary;
