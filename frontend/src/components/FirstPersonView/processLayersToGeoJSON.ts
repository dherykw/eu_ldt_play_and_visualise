// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { LayerConfig, MapSource } from '../Maps/maps.interfaces';
import { GeographicalBoundary } from '../../models/municipalities.model';

const UNIT_MULTIPLIERS: Record<string, number> = {
  M: 1,
  DM: 0.1,
  CM: 0.01,
  MM: 0.001,
};

const DEFAULT_COLOR = '#808080';
const DEFAULT_CIRCLE_RADIUS = 5;
const DEFAULT_TEXT_SIZE = 32;
/*eslint-disable*/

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

  const walk = (coords: any): boolean => {
    if (!coords) return false;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      return isCoordWithinBoundary(coords as GeoJSON.Position, boundary);
    }
    if (Array.isArray(coords)) {
      for (const c of coords) {
        if (walk(c)) return true;
      }
    }
    return false;
  };

  type GeometryWithCoordinates = Exclude<GeoJSON.Geometry, GeoJSON.GeometryCollection>;

  const walkGeometry = (geometry: GeoJSON.Geometry): boolean => {
    if (geometry.type === 'GeometryCollection') {
      return geometry.geometries?.some((g) => walkGeometry(g)) ?? false;
    }
    return walk((geometry as GeometryWithCoordinates).coordinates);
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

const getHeightValue = (feature: GeoJSON.Feature, heightFieldName: string): number | undefined => {
  const value = feature.properties?.[heightFieldName];
  return typeof value === 'number' ? value : undefined;
};

const calculateConvertedHeight = (
  heightValue: number | undefined,
  unit: string,
): number | undefined => {
  if (heightValue === undefined) return undefined;
  const multiplier = UNIT_MULTIPLIERS[unit] || 1;
  return heightValue * multiplier;
};

const processExtrusionFeature = (
  feature: GeoJSON.Feature,
  layer: LayerConfig,
): GeoJSON.Feature | null => {
  const { height: heightFieldName, color, unit } = layer.configuration;

  if (!feature.geometry) return null;

  const heightValue = getHeightValue(feature, heightFieldName);
  const convertedHeight = calculateConvertedHeight(heightValue, unit);

  if (convertedHeight === undefined) return null;

  return {
    type: 'Feature',
    geometry: feature.geometry,
    properties: {
      ...(feature.properties ?? {}),
      vr_height: convertedHeight,
      vr_color: color || DEFAULT_COLOR,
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
      vr_color: color || DEFAULT_COLOR,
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
      vr_color: color || DEFAULT_COLOR,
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

    if (processed.length > 0) {
      let minLon = Number.POSITIVE_INFINITY;
      let maxLon = Number.NEGATIVE_INFINITY;
      let minLat = Number.POSITIVE_INFINITY;
      let maxLat = Number.NEGATIVE_INFINITY;
      let sample: GeoJSON.Position | null = null;

      processed.forEach((feature) => {
        const geom = feature.geometry;
        if (!geom) return;
        const coords: GeoJSON.Position[] =
          geom.type === 'Point'
            ? [geom.coordinates as GeoJSON.Position]
            : geom.type === 'MultiPoint'
              ? (geom.coordinates as GeoJSON.Position[])
              : [];
        coords.forEach((coord) => {
          if (!Array.isArray(coord) || coord.length < 2) return;
          const lon = Number(coord[0]);
          const lat = Number(coord[1]);
          if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
          minLon = Math.min(minLon, lon);
          maxLon = Math.max(maxLon, lon);
          minLat = Math.min(minLat, lat);
          maxLat = Math.max(maxLat, lat);
          if (!sample) sample = coord;
        });
      });

      // eslint-disable-next-line no-console
          }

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

  // eslint-disable-next-line no-console
  
  return collection;
}

export const filterGeoJSONByBoundary = filterFeatureCollectionByBoundary;
