// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Vector3 } from '@babylonjs/core';
import { resolveTextValue } from './GeoFeatureProps';
import type {
  GeoJSONFeature,
  GeoJSONFile,
  GeoJSONMultiPoint,
  GeoJSONMultiPolygon,
  GeoJSONPolygon,
  GeoJSONPosition,
} from './GeoTypes';

type ToWorldFn = (lon: number, lat: number, lon0: number, lat0: number) => Vector3;
type GetWorldOffsetFn = () => Vector3 | null;

export default class GeoDataParser {
  private readonly toWorld: ToWorldFn;
  private readonly getWorldOffset: GetWorldOffsetFn;

  constructor(options: { toWorld: ToWorldFn; getWorldOffset: GetWorldOffsetFn }) {
    this.toWorld = options.toWorld;
    this.getWorldOffset = options.getWorldOffset;
  }

  public parseGeoJSON(data: unknown): {
    list: GeoJSONFeature[];
    lon0: number | null;
    lat0: number | null;
  } {
    const list = this.extractFeatureList(data);
    if (list.length === 0) return { list: [], lon0: null, lat0: null };

    const firstGeometry = this.findFirstGeometry(list);
    if (!firstGeometry) return { list: [], lon0: null, lat0: null };

    const origin = this.extractOriginFromGeometry(firstGeometry);
    if (!origin) return { list: [], lon0: null, lat0: null };

    return { list, lon0: origin.lon0, lat0: origin.lat0 };
  }

  private extractFeatureList(data: unknown): GeoJSONFeature[] {
    const json = data as GeoJSONFile;
    const featuresFromRoot = Array.isArray(json.features) ? json.features : undefined;
    const featuresFromData = Array.isArray(json.data?.features) ? json.data.features : undefined;
    return featuresFromRoot ?? featuresFromData ?? [];
  }

  private findFirstGeometry(list: GeoJSONFeature[]): {
    type: 'Polygon' | 'MultiPolygon' | 'Point' | 'MultiPoint';
    coordinates: GeoJSONPolygon | GeoJSONMultiPolygon | GeoJSONPosition | GeoJSONMultiPoint;
  } | null {
    const first = list.find((feature) => feature.geometry?.coordinates && feature.geometry.type);
    if (!first?.geometry?.coordinates || !first.geometry.type) return null;
    return {
      type: first.geometry.type,
      coordinates: first.geometry.coordinates,
    };
  }

  private extractOriginFromGeometry(geometry: {
    type: 'Polygon' | 'MultiPolygon' | 'Point' | 'MultiPoint';
    coordinates: GeoJSONPolygon | GeoJSONMultiPolygon | GeoJSONPosition | GeoJSONMultiPoint;
  }): { lon0: number; lat0: number } | null {
    if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') {
      const root: GeoJSONMultiPolygon =
        geometry.type === 'Polygon'
          ? [geometry.coordinates as GeoJSONPolygon]
          : (geometry.coordinates as GeoJSONMultiPolygon);

      const ring = root[0]?.[0];
      if (!Array.isArray(ring) || ring.length === 0) return null;

      const p0 = ring[0];
      if (!Array.isArray(p0) || p0.length < 2) return null;

      return { lon0: p0[0], lat0: p0[1] };
    }

    if (geometry.type === 'Point') {
      const p0 = geometry.coordinates as GeoJSONPosition;
      if (!Array.isArray(p0) || p0.length < 2) return null;
      return { lon0: p0[0], lat0: p0[1] };
    }

    if (geometry.type === 'MultiPoint') {
      const pts = geometry.coordinates as GeoJSONMultiPoint;
      const p0 = pts?.[0];
      if (!Array.isArray(p0) || p0.length < 2) return null;
      return { lon0: p0[0], lat0: p0[1] };
    }

    return null;
  }

  public findSceneFocusPoint(list: GeoJSONFeature[], lon0: number, lat0: number): Vector3 | null {
    let sumX = 0;
    let sumZ = 0;
    let count = 0;

    list.forEach((feature) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      const textValue = resolveTextValue(feature.properties);
      if (textValue) return;

      if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
        const centroid = this.getPolygonCentroid(
          {
            type: geom.type,
            coordinates: geom.coordinates as GeoJSONPolygon | GeoJSONMultiPolygon,
          },
          lon0,
          lat0,
        );
        if (!centroid) return;
        sumX += centroid.x;
        sumZ += centroid.z;
        count += 1;
        return;
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        const points = this.getPointGeometryPoints(
          {
            type: geom.type,
            coordinates: geom.coordinates as GeoJSONPosition | GeoJSONMultiPoint,
          },
          lon0,
          lat0,
        );
        if (points.length === 0) return;
        points.forEach((point) => {
          sumX += point.x;
          sumZ += point.z;
          count += 1;
        });
      }
    });

    if (count === 0) return null;
    return new Vector3(sumX / count, 0, sumZ / count);
  }

  private getPolygonCentroid(
    geom: { type: 'Polygon' | 'MultiPolygon'; coordinates: GeoJSONPolygon | GeoJSONMultiPolygon },
    lon0: number,
    lat0: number,
  ): Vector3 | null {
    const coords: GeoJSONMultiPolygon =
      geom.type === 'Polygon'
        ? [geom.coordinates as GeoJSONPolygon]
        : (geom.coordinates as GeoJSONMultiPolygon);
    const ring0 = coords[0]?.[0];
    if (!Array.isArray(ring0) || ring0.length === 0) return null;

    let cx = 0;
    let cz = 0;
    let pts = 0;
    for (const coord of ring0) {
      const point = this.getWorldPoint(coord, lon0, lat0);
      if (!point) continue;
      cx += point.x;
      cz += point.z;
      pts += 1;
    }
    if (pts === 0) return null;
    return new Vector3(cx / pts, 0, cz / pts);
  }

  private getPointGeometryPoints(
    geom: { type: 'Point' | 'MultiPoint'; coordinates: GeoJSONPosition | GeoJSONMultiPoint },
    lon0: number,
    lat0: number,
  ): Vector3[] {
    const coords: GeoJSONMultiPoint =
      geom.type === 'Point'
        ? ([geom.coordinates as GeoJSONPosition] as GeoJSONMultiPoint)
        : (geom.coordinates as GeoJSONMultiPoint);

    return coords
      .map((coord) => this.getWorldPoint(coord, lon0, lat0))
      .filter((point): point is Vector3 => Boolean(point));
  }

  public getWorldPoint(coord: GeoJSONPosition, lon0: number, lat0: number): Vector3 | null {
    if (!Array.isArray(coord) || coord.length < 2) return null;
    const raw = this.toWorld(coord[0], coord[1], lon0, lat0);
    const offset = this.getWorldOffset();
    const point = offset ? raw.add(offset) : raw;
    if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) return null;
    return point;
  }
}
