// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { GeographicalBoundary } from '../models/municipalities.model.js';

export const DEFAULT_BOUNDARIES: GeographicalBoundary = {
  minLatitude: 35,
  minLongitude: -24.5,
  maxLatitude: 71,
  maxLongitude: 40,
};

export const combineBoundaries = (boundaries: GeographicalBoundary[]): GeographicalBoundary => {
  if (!boundaries || boundaries.length === 0) {
    return DEFAULT_BOUNDARIES;
  }

  return boundaries.reduce(
    (acc, current) => ({
      minLatitude: Math.min(acc.minLatitude, current.minLatitude),
      minLongitude: Math.min(acc.minLongitude, current.minLongitude),
      maxLatitude: Math.max(acc.maxLatitude, current.maxLatitude),
      maxLongitude: Math.max(acc.maxLongitude, current.maxLongitude),
    }),
    boundaries[0],
  );
};

export const calculateBoundaryFromPoint = (
  center: { latitude: number; longitude: number },
  radiusKm: number,
): GeographicalBoundary => {
  const EARTH_RADIUS_KM = 6371;
  const latRadian = (center.latitude * Math.PI) / 180;

  const latDelta = (radiusKm / EARTH_RADIUS_KM) * (180 / Math.PI);
  const lonDelta = (radiusKm / (EARTH_RADIUS_KM * Math.cos(latRadian))) * (180 / Math.PI);

  return {
    minLatitude: center.latitude - latDelta,
    minLongitude: center.longitude - lonDelta,
    maxLatitude: center.latitude + latDelta,
    maxLongitude: center.longitude + lonDelta,
  };
};
