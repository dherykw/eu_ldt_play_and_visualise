// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Vector3 } from '@babylonjs/core';
import type { BBox, GeoJSONFile, LonLatBounds } from './GeoTypes';

export const convertLonLatToWorld = (
  lon: number,
  lat: number,
  lon0: number,
  lat0: number,
): Vector3 => {
  const radius = 6378137;
  const radFactor = Math.PI / 180;
  const dx = (lon - lon0) * radFactor * radius * Math.cos(lat0 * radFactor);
  const dz = (lat - lat0) * radFactor * radius;
  return new Vector3(dx, 0, dz);
};

export const convertLonLatToWorldWebMercator = (
  lon: number,
  lat: number,
  lon0: number,
  lat0: number,
): Vector3 => {
  const radius = 6378137;
  const radFactor = Math.PI / 180;
  const dx = (lon - lon0) * radFactor * radius;
  const y0 = Math.log(Math.tan(Math.PI / 4 + (lat0 * radFactor) / 2));
  const y1 = Math.log(Math.tan(Math.PI / 4 + (lat * radFactor) / 2));
  const dz = (y1 - y0) * radius;
  return new Vector3(dx, 0, dz);
};

export const computeLonLatBounds = (
  data: unknown,
  paddingFactor: number = 0.1,
): LonLatBounds | null => {
  try {
    const json = data as GeoJSONFile | null;
    const rootFeatures = Array.isArray(json?.features) ? json.features : null;
    const dataFeatures = Array.isArray(json?.data?.features) ? json.data.features : null;
    const features = rootFeatures ?? dataFeatures ?? [];

    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;

    const pushCoord = (lon: number, lat: number) => {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
      minLon = Math.min(minLon, lon);
      maxLon = Math.max(maxLon, lon);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    };

    const walk = (coords: unknown) => {
      if (!coords) return;
      if (Array.isArray(coords)) {
        if (coords.length >= 2 && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
          pushCoord(coords[0], coords[1]);
          return;
        }
        coords.forEach((c) => walk(c));
      }
    };

    features.forEach((f) => {
      const g = f?.geometry;
      if (!g?.coordinates) return;
      walk(g.coordinates);
    });

    if (!isFinite(minLon) || !isFinite(minLat)) return null;

    const p = Math.max(0, paddingFactor);
    const lonPadding = (maxLon - minLon) * p;
    const latPadding = (maxLat - minLat) * p;

    return {
      minLon: minLon - lonPadding,
      maxLon: maxLon + lonPadding,
      minLat: minLat - latPadding,
      maxLat: maxLat + latPadding,
    };
  } catch {
    return null;
  }
};

export const computeWorldXZBoundsFromGeoBounds = (
  bounds: LonLatBounds,
  lon0: number,
  lat0: number,
  worldOffset: Vector3 | null,
  mode: 'basic' | 'bbox' | 'tiles' = 'basic',
): BBox => {
  const corners: Array<[number, number]> = [
    [bounds.minLon, bounds.minLat],
    [bounds.minLon, bounds.maxLat],
    [bounds.maxLon, bounds.minLat],
    [bounds.maxLon, bounds.maxLat],
  ];

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  corners.forEach(([lon, lat]) => {
    const p =
      mode === 'tiles'
        ? convertLonLatToWorldWebMercator(lon, lat, lon0, lat0)
        : convertLonLatToWorld(lon, lat, lon0, lat0);
    if (worldOffset) p.addInPlace(worldOffset);
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z);
    maxZ = Math.max(maxZ, p.z);
  });

  const pad = mode === 'tiles' ? 0 : 10;
  return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
};
