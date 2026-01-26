import { Vector3 } from '@babylonjs/core';
import { resolveTextValue } from './GeoFeatureProps';
import type {
  GeoJSONFeature,
  GeoJSONFile,
  GeoJSONMultiPoint,
  GeoJSONMultiPolygon,
  GeoJSONPoint,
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
    const json = data as GeoJSONFile;

    const featuresFromRoot = Array.isArray(json.features) ? json.features : undefined;
    const featuresFromData = Array.isArray(json.data?.features) ? json.data.features : undefined;
    const list = featuresFromRoot ?? featuresFromData ?? [];

    if (list.length === 0) return { list: [], lon0: null, lat0: null };

    const first = list.find((feature) => feature.geometry?.coordinates && feature.geometry.type);
    if (!first?.geometry?.coordinates) return { list: [], lon0: null, lat0: null };

    const firstGeometry = first.geometry;

    let lon0: number | null = null;
    let lat0: number | null = null;

    if (firstGeometry.type === 'Polygon' || firstGeometry.type === 'MultiPolygon') {
      const root: GeoJSONMultiPolygon =
        firstGeometry.type === 'Polygon'
          ? [firstGeometry.coordinates as GeoJSONPolygon]
          : (firstGeometry.coordinates as GeoJSONMultiPolygon);

      const ring = root[0]?.[0];
      if (!Array.isArray(ring) || ring.length === 0) return { list: [], lon0: null, lat0: null };

      const p0 = ring[0];
      if (!Array.isArray(p0) || p0.length < 2) return { list: [], lon0: null, lat0: null };

      lon0 = p0[0];
      lat0 = p0[1];
    }

    if (firstGeometry.type === 'Point') {
      const p0 = firstGeometry.coordinates as GeoJSONPoint;
      if (!Array.isArray(p0) || p0.length < 2) return { list: [], lon0: null, lat0: null };
      lon0 = p0[0];
      lat0 = p0[1];
    }

    if (firstGeometry.type === 'MultiPoint') {
      const pts = firstGeometry.coordinates as GeoJSONMultiPoint;
      const p0 = pts?.[0];
      if (!Array.isArray(p0) || p0.length < 2) return { list: [], lon0: null, lat0: null };
      lon0 = p0[0];
      lat0 = p0[1];
    }

    if (lon0 === null || lat0 === null) return { list: [], lon0: null, lat0: null };

    return { list, lon0, lat0 };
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
        const coords: GeoJSONMultiPolygon =
          geom.type === 'Polygon'
            ? [geom.coordinates as GeoJSONPolygon]
            : (geom.coordinates as GeoJSONMultiPolygon);
        const ring0 = coords[0]?.[0];
        if (!Array.isArray(ring0) || ring0.length === 0) return;

        let cx = 0;
        let cz = 0;
        let pts = 0;
        for (const coord of ring0) {
          if (Array.isArray(coord) && coord.length >= 2) {
            const point = this.getWorldPoint(coord, lon0, lat0);
            if (point) {
              cx += point.x;
              cz += point.z;
              pts += 1;
            }
          }
        }
        if (pts > 0) {
          sumX += cx / pts;
          sumZ += cz / pts;
          count += 1;
        }
        return;
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        const coords: GeoJSONMultiPoint =
          geom.type === 'Point'
            ? ([geom.coordinates as GeoJSONPoint] as GeoJSONMultiPoint)
            : (geom.coordinates as GeoJSONMultiPoint);

        coords.forEach((coord) => {
          const point = this.getWorldPoint(coord, lon0, lat0);
          if (point) {
            sumX += point.x;
            sumZ += point.z;
            count += 1;
          }
        });
      }
    });

    if (count === 0) return null;
    return new Vector3(sumX / count, 0, sumZ / count);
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
