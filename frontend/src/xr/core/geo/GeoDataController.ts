import { Vector3 } from '@babylonjs/core';
import SceneBuilder from '../SceneBuilder';
import { computeLonLatBounds } from './GeoMath';
import {
  resolveColorHex,
  resolveFeatureKey,
  resolveHeightMeters,
  resolvePointElevationMeters,
  resolvePointFeatureKey,
  resolveRadiusMeters,
  resolveTextSize,
  resolveTextValue,
} from './GeoFeatureProps';
import type GeoDataParser from './GeoDataParser';
import type {
  BBox,
  GeoJSONMultiPoint,
  GeoJSONMultiPolygon,
  GeoJSONPoint,
  GeoJSONPolygon,
  LonLatBounds,
} from './GeoTypes';
import type CameraManager from '../cameras/CameraManager';
import type InteractionManager from '../interaction/InteractionManager';
import type FeatureMaterialFactory from '../render/FeatureMaterialFactory';
import type FeatureRenderer from '../render/FeatureRenderer';
import type { HeightmapResult } from '../terrain/TerrainHeightmapProvider';
import type { SimpleWaterLayer } from '../terrain/SimpleWaterLayer';
import type { Mesh } from '@babylonjs/core';

type FloorMode = 'basic' | 'bbox' | 'tiles';
type XRMode = 'vr' | 'ar' | 'none';

interface GeoDataControllerContext {
  geoDataParser: GeoDataParser;
  featureRenderer: FeatureRenderer;
  materialFactory: FeatureMaterialFactory;
  interactionManager: InteractionManager;
  cameraManager: CameraManager;
  obstacleMeshes: Mesh[];
  meshByFeatureKey: Map<string, Mesh>;
  enableTerrain: boolean;
  getFloorMode: () => FloorMode;
  getXRMode: () => XRMode;
  setFloorMode: (mode: FloorMode) => void;
  buildTerrain: (geojson: GeoJSON.FeatureCollection, lon0: number, lat0: number) => Promise<void>;
  sampleTerrainScaled: (lon: number, lat: number) => number;
  checkAndNotifySceneReady: () => void;
  setGeoBounds: (bounds: LonLatBounds | null) => void;
  setOrigin: (lon0: number, lat0: number) => void;
  setWorldOffset: (offset: Vector3 | null) => void;
  getWorldOffset: () => Vector3 | null;
  setBBox: (bbox: BBox | null) => void;
  setCentroid: (centroid: Vector3 | null) => void;
  getHeightmapResult: () => HeightmapResult | null;
  setHeightmapResult: (result: HeightmapResult | null) => void;
  getTerrainMesh: () => Mesh | null;
  setTerrainMesh: (mesh: Mesh | null) => void;
  getWaterLayer: () => SimpleWaterLayer | null;
  setWaterLayer: (layer: SimpleWaterLayer | null) => void;
  getHasBuiltOnce: () => boolean;
  setHasBuiltOnce: (value: boolean) => void;
  convertLonLatToWorld: (lon: number, lat: number, lon0: number, lat0: number) => Vector3;
}

export default class GeoDataController {
  private readonly ctx: GeoDataControllerContext;

  constructor(ctx: GeoDataControllerContext) {
    this.ctx = ctx;
  }

  public async loadGeoJSON(data: unknown): Promise<void> {
    const { list, lon0, lat0 } = this.ctx.geoDataParser.parseGeoJSON(data);
    if (!list || list.length === 0 || lon0 === null || lat0 === null) return;

    this.ctx.setGeoBounds(computeLonLatBounds(data, 0));
    this.ctx.setOrigin(lon0, lat0);

    const sum = new Vector3(0, 0, 0);
    let count = 0;

    list.forEach((feature) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
        const coords: GeoJSONMultiPolygon =
          geom.type === 'Polygon'
            ? [geom.coordinates as GeoJSONPolygon]
            : (geom.coordinates as GeoJSONMultiPolygon);

        const ring0 = coords[0]?.[0];
        if (!Array.isArray(ring0) || ring0.length < 3) return;

        let cx = 0;
        let cz = 0;
        let ptsCount = 0;

        for (const coord of ring0) {
          if (Array.isArray(coord) && coord.length >= 2) {
            const point = this.ctx.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
            if (!Number.isNaN(point.x) && !Number.isNaN(point.z)) {
              cx += point.x;
              cz += point.z;
              ptsCount += 1;
            }
          }
        }

        if (ptsCount > 0) {
          sum.addInPlace(new Vector3(cx / ptsCount, 0, cz / ptsCount));
          count += 1;
        }
      }

      if (geom.type === 'Point') {
        const coord = geom.coordinates as GeoJSONPoint;
        if (!Array.isArray(coord) || coord.length < 2) return;
        const point = this.ctx.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
        if (!Number.isNaN(point.x) && !Number.isNaN(point.z)) {
          sum.addInPlace(new Vector3(point.x, 0, point.z));
          count += 1;
        }
      }

      if (geom.type === 'MultiPoint') {
        const coords = geom.coordinates as GeoJSONMultiPoint;
        if (!Array.isArray(coords) || coords.length === 0) return;
        coords.forEach((coord) => {
          if (!Array.isArray(coord) || coord.length < 2) return;
          const point = this.ctx.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
          if (!Number.isNaN(point.x) && !Number.isNaN(point.z)) {
            sum.addInPlace(new Vector3(point.x, 0, point.z));
            count += 1;
          }
        });
      }
    });

    if (count === 0) return;

    const centroidWorld = sum.scale(1 / count);
    this.ctx.setWorldOffset(centroidWorld.clone().negate());

    this.ctx.obstacleMeshes.forEach((m) => {
      if (!m.isDisposed()) m.dispose();
    });
    this.ctx.obstacleMeshes.length = 0;
    this.ctx.meshByFeatureKey.clear();

    const waterLayer = this.ctx.getWaterLayer();
    if (waterLayer) {
      waterLayer.dispose();
      this.ctx.setWaterLayer(null);
    }

    const shouldUseTerrain =
      this.ctx.enableTerrain &&
      this.ctx.getFloorMode() !== 'tiles' &&
      this.ctx.getXRMode() !== 'ar';
    if (shouldUseTerrain) {
      const geojsonData = data as GeoJSON.FeatureCollection;
      await this.ctx.buildTerrain(geojsonData, lon0, lat0);
    } else {
      this.ctx.setHeightmapResult(null);

      const terrainMesh = this.ctx.getTerrainMesh();
      if (terrainMesh && !terrainMesh.isDisposed()) {
        try {
          terrainMesh.dispose();
        } catch {
          // ignore
        }
      }
      this.ctx.setTerrainMesh(null);
    }

    let globalMinX = Number.POSITIVE_INFINITY;
    let globalMaxX = Number.NEGATIVE_INFINITY;
    let globalMinZ = Number.POSITIVE_INFINITY;
    let globalMaxZ = Number.NEGATIVE_INFINITY;

    const textFocusPoint = this.ctx.geoDataParser.findSceneFocusPoint(list, lon0, lat0);

    list.forEach((feature, idx) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
        const coords: GeoJSONMultiPolygon =
          geom.type === 'Polygon'
            ? [geom.coordinates as GeoJSONPolygon]
            : (geom.coordinates as GeoJSONMultiPolygon);

        const heightMeters = resolveHeightMeters(feature.properties);
        const colorHex = resolveColorHex(feature.properties);

        const result = this.ctx.featureRenderer.drawExtruded(
          coords,
          lon0,
          lat0,
          heightMeters,
          colorHex,
        );
        if (!result) return;

        const featureKey = resolveFeatureKey(feature.properties, idx);
        this.ctx.meshByFeatureKey.set(featureKey, result.mesh);

        const label =
          feature.properties?.name ??
          String(feature.properties?.height ?? feature.properties?.vr_height ?? 'Building');

        this.ctx.interactionManager.registerMesh(
          result.mesh,
          label,
          feature.properties ?? undefined,
        );

        globalMinX = Math.min(globalMinX, result.bbox.minX);
        globalMaxX = Math.max(globalMaxX, result.bbox.maxX);
        globalMinZ = Math.min(globalMinZ, result.bbox.minZ);
        globalMaxZ = Math.max(globalMaxZ, result.bbox.maxZ);
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        const colorHex = resolveColorHex(feature.properties);
        const radiusMeters = resolveRadiusMeters(feature.properties);
        const elevationMeters = resolvePointElevationMeters(feature.properties);
        const textValue = resolveTextValue(feature.properties);
        const textSize = resolveTextSize(feature.properties);
        const coords: GeoJSONMultiPoint =
          geom.type === 'Point'
            ? ([geom.coordinates as GeoJSONPoint] as GeoJSONMultiPoint)
            : (geom.coordinates as GeoJSONMultiPoint);

        coords.forEach((coord, pointIndex) => {
          const isText = Boolean(textValue);
          if (isText) {
            if (textFocusPoint) {
              const point = this.ctx.geoDataParser.getWorldPoint(coord, lon0, lat0);
              if (!point) return;
            }
          }
          const mesh = isText
            ? this.ctx.featureRenderer.drawTextBillboard(
                coord,
                lon0,
                lat0,
                textValue ?? '',
                textSize,
                elevationMeters,
                colorHex,
              )
            : this.ctx.featureRenderer.drawPointSphere(
                coord,
                lon0,
                lat0,
                radiusMeters,
                elevationMeters,
                colorHex,
              );
          if (!mesh) return;
          const featureKey = resolvePointFeatureKey(
            feature.properties,
            idx,
            geom.type === 'MultiPoint' ? pointIndex : undefined,
            isText ? 'text' : 'circle',
          );
          this.ctx.meshByFeatureKey.set(featureKey, mesh);

          const label =
            feature.properties?.name ??
            (isText
              ? (textValue ?? 'Label')
              : String(feature.properties?.radius ?? feature.properties?.vr_radius ?? 'Point'));

          this.ctx.interactionManager.registerMesh(mesh, label, feature.properties ?? undefined);

          const radius = isText ? Math.max(0.1, textSize * 0.01) : Math.max(0.01, radiusMeters);
          globalMinX = Math.min(globalMinX, mesh.position.x - radius);
          globalMaxX = Math.max(globalMaxX, mesh.position.x + radius);
          globalMinZ = Math.min(globalMinZ, mesh.position.z - radius);
          globalMaxZ = Math.max(globalMaxZ, mesh.position.z + radius);
        });
      }
    });

    const hasValidBounds =
      globalMinX !== Number.POSITIVE_INFINITY &&
      globalMaxX !== Number.NEGATIVE_INFINITY &&
      globalMinZ !== Number.POSITIVE_INFINITY &&
      globalMaxZ !== Number.NEGATIVE_INFINITY;

    this.ctx.setBBox(
      hasValidBounds
        ? { minX: globalMinX, maxX: globalMaxX, minZ: globalMinZ, maxZ: globalMaxZ }
        : null,
    );

    this.ctx.setCentroid(Vector3.Zero());

    const cam = this.ctx.cameraManager.current.camera;
    cam.position.set(0, 1.7, 0);

    this.ctx.setFloorMode(this.ctx.getFloorMode());

    const floorMesh = SceneBuilder.floor?.mesh ?? null;
    if (this.ctx.getHeightmapResult() && floorMesh) {
      try {
        floorMesh.isVisible = false;
        floorMesh.setEnabled(false);
      } catch {
        // ignore
      }
    } else if (floorMesh) {
      try {
        floorMesh.setEnabled(true);
        floorMesh.isVisible = true;
      } catch {
        // ignore
      }
    }

    this.ctx.setHasBuiltOnce(true);

    this.ctx.checkAndNotifySceneReady();
  }

  public async updateGeoData(data: unknown): Promise<void> {
    if (!this.ctx.getHasBuiltOnce() || this.ctx.meshByFeatureKey.size === 0) {
      await this.loadGeoJSON(data);
      return;
    }

    const { list, lon0, lat0 } = this.ctx.geoDataParser.parseGeoJSON(data);
    if (!list || list.length === 0 || lon0 === null || lat0 === null) return;

    if (!this.ctx.getWorldOffset()) {
      await this.loadGeoJSON(data);
      return;
    }

    const seen = new Set<string>();

    const textFocusPoint = this.ctx.geoDataParser.findSceneFocusPoint(list, lon0, lat0);

    list.forEach((feature, idx) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
        const featureKey = resolveFeatureKey(feature.properties, idx);
        seen.add(featureKey);

        const existingMesh = this.ctx.meshByFeatureKey.get(featureKey);

        const heightMeters = resolveHeightMeters(feature.properties);
        const colorHex = resolveColorHex(feature.properties);

        if (!existingMesh) {
          const coords: GeoJSONMultiPolygon =
            geom.type === 'Polygon'
              ? [geom.coordinates as GeoJSONPolygon]
              : (geom.coordinates as GeoJSONMultiPolygon);

          const result = this.ctx.featureRenderer.drawExtruded(
            coords,
            lon0,
            lat0,
            heightMeters,
            colorHex,
          );
          if (!result) return;

          this.ctx.meshByFeatureKey.set(featureKey, result.mesh);

          const label =
            feature.properties?.name ??
            String(feature.properties?.vr_height ?? feature.properties?.height ?? 'Building');

          this.ctx.interactionManager.registerMesh(
            result.mesh,
            label,
            feature.properties ?? undefined,
          );

          return;
        }

        this.ctx.materialFactory.applyColor(existingMesh, colorHex);
        this.ctx.materialFactory.applyHeight(existingMesh, heightMeters);

        existingMesh.setEnabled(true);
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        const colorHex = resolveColorHex(feature.properties);
        const radiusMeters = resolveRadiusMeters(feature.properties);
        const elevationMeters = resolvePointElevationMeters(feature.properties);
        const textValue = resolveTextValue(feature.properties);
        const textSize = resolveTextSize(feature.properties);
        const coords: GeoJSONMultiPoint =
          geom.type === 'Point'
            ? ([geom.coordinates as GeoJSONPoint] as GeoJSONMultiPoint)
            : (geom.coordinates as GeoJSONMultiPoint);

        coords.forEach((coord, pointIndex) => {
          const isText = Boolean(textValue);
          const featureKey = resolvePointFeatureKey(
            feature.properties,
            idx,
            geom.type === 'MultiPoint' ? pointIndex : undefined,
            isText ? 'text' : 'circle',
          );
          seen.add(featureKey);

          const existingMesh = this.ctx.meshByFeatureKey.get(featureKey);

          if (isText) {
            if (textFocusPoint) {
              const point = this.ctx.geoDataParser.getWorldPoint(coord, lon0, lat0);
              if (!point) {
                if (existingMesh && !existingMesh.isDisposed()) {
                  existingMesh.setEnabled(false);
                }
                return;
              }
            }
          }

          if (!existingMesh) {
            const mesh = isText
              ? this.ctx.featureRenderer.drawTextBillboard(
                  coord,
                  lon0,
                  lat0,
                  textValue ?? '',
                  textSize,
                  elevationMeters,
                  colorHex,
                )
              : this.ctx.featureRenderer.drawPointSphere(
                  coord,
                  lon0,
                  lat0,
                  radiusMeters,
                  elevationMeters,
                  colorHex,
                );
            if (!mesh) return;
            this.ctx.meshByFeatureKey.set(featureKey, mesh);

            const label =
              feature.properties?.name ??
              (isText
                ? (textValue ?? 'Label')
                : String(feature.properties?.radius ?? feature.properties?.vr_radius ?? 'Point'));

            this.ctx.interactionManager.registerMesh(mesh, label, feature.properties ?? undefined);
            return;
          }

          if (!isText) {
            this.ctx.materialFactory.applyColor(existingMesh, colorHex);
            this.ctx.materialFactory.applyRadius(existingMesh, radiusMeters);
          }
          if (Array.isArray(coord) && coord.length >= 2) {
            const baseY = this.ctx.sampleTerrainScaled(coord[0], coord[1]);
            const y = baseY + Math.max(0.01, radiusMeters) + Math.max(0, elevationMeters);
            existingMesh.position.y = y;
          }
          existingMesh.setEnabled(true);
        });
      }
    });

    this.ctx.meshByFeatureKey.forEach((mesh, key) => {
      if (!seen.has(key)) {
        if (!mesh.isDisposed()) {
          mesh.setEnabled(false);
        }
      }
    });

    this.ctx.setFloorMode(this.ctx.getFloorMode());
  }
}
