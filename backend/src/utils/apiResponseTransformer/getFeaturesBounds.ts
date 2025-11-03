// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Feature, Geometry, GeometryCollection, Position } from 'geojson';

export type BoundingBox = [number, number, number, number];

function getPoints(geometry: Geometry | GeometryCollection | null): Position[] {
  if (!geometry) {
    return [];
  }

  if (geometry.type === 'GeometryCollection') {
    return geometry.geometries.flatMap(getPoints);
  }

  const { type, coordinates } = geometry;

  switch (type) {
    case 'Point':
      return [coordinates];

    case 'MultiPoint':
    case 'LineString':
      return coordinates;

    case 'MultiLineString':
    case 'Polygon':
      return coordinates.flat(1);

    case 'MultiPolygon':
      return coordinates.flat(2);

    default:
      return [];
  }
}

export function getFeaturesBounds(
  features: Feature<Geometry | GeometryCollection, Record<string, unknown>>[]
): BoundingBox | null {
  const allPoints = features.flatMap((feature) => getPoints(feature.geometry));

  if (allPoints.length === 0) {
    return null;
  }

  const bounds = allPoints.reduce(
    (acc, [lon, lat]) => ({
      minLon: Math.min(acc.minLon, lon),
      minLat: Math.min(acc.minLat, lat),
      maxLon: Math.max(acc.maxLon, lon),
      maxLat: Math.max(acc.maxLat, lat),
    }),
    {
      minLon: Infinity,
      minLat: Infinity,
      maxLon: -Infinity,
      maxLat: -Infinity,
    }
  );

  return [bounds.minLon, bounds.minLat, bounds.maxLon, bounds.maxLat];
}
