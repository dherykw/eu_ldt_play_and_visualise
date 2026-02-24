// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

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
  GeoJSONPosition,
  GeoJSONPolygon,
  GeoJSONFeature,
  LonLatBounds,
} from './GeoTypes';
import type CameraManager from '../cameras/CameraManager';
import type InteractionManager from '../interaction/InteractionManager';
import type FeatureMaterialFactory from '../render/FeatureMaterialFactory';
import type FeatureRenderer from '../render/FeatureRenderer';
import type { HeightmapResult } from '../terrain/TerrainHeightmapProvider';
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
    const parsed = this.parseGeoJSONInput(data);
    if (!parsed) return;

    const { list, lon0, lat0 } = parsed;
    this.ctx.setGeoBounds(computeLonLatBounds(data, 0));
    this.ctx.setOrigin(lon0, lat0);

    const worldOffset = this.computeWorldOffset(list, lon0, lat0);
    if (!worldOffset) return;
    this.ctx.setWorldOffset(worldOffset);

    this.resetSceneMeshes();
    await this.applyTerrain(data, lon0, lat0);

    const bbox = this.buildMeshesAndBounds(list, lon0, lat0);
    this.ctx.setBBox(bbox);

    this.ctx.setCentroid(Vector3.Zero());
    this.resetCameraPosition();
    this.ctx.setFloorMode(this.ctx.getFloorMode());
    this.updateFloorVisibility();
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
        this.updatePolygonFeature({
          feature,
          geom: {
            type: geom.type,
            coordinates: geom.coordinates as GeoJSONPolygon | GeoJSONMultiPolygon,
          },
          idx,
          lon0,
          lat0,
          seen,
        });
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        this.updatePointFeature({
          feature,
          geom: {
            type: geom.type,
            coordinates: geom.coordinates as GeoJSONPosition | GeoJSONMultiPoint,
          },
          idx,
          lon0,
          lat0,
          textFocusPoint,
          seen,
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

  private updatePolygonFeature(options: {
    feature: GeoJSONFeature;
    geom: { type: 'Polygon' | 'MultiPolygon'; coordinates: GeoJSONPolygon | GeoJSONMultiPolygon };
    idx: number;
    lon0: number;
    lat0: number;
    seen: Set<string>;
  }): void {
    const { feature, geom, idx, lon0, lat0, seen } = options;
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

      this.ctx.interactionManager.registerMesh(result.mesh, label, feature.properties ?? undefined);
      return;
    }

    this.ctx.materialFactory.applyColor(existingMesh, colorHex);
    this.ctx.materialFactory.applyHeight(existingMesh, heightMeters);

    existingMesh.setEnabled(true);
  }

  private updatePointFeature(options: {
    feature: GeoJSONFeature;
    geom: { type: 'Point' | 'MultiPoint'; coordinates: GeoJSONPosition | GeoJSONMultiPoint };
    idx: number;
    lon0: number;
    lat0: number;
    textFocusPoint: ReturnType<GeoDataParser['findSceneFocusPoint']>;
    seen: Set<string>;
  }): void {
    const { feature, geom, idx, lon0, lat0, textFocusPoint, seen } = options;
    const { colorHex, radiusMeters, elevationMeters, textValue, textSize } =
      this.resolvePointStyle(feature);
    const coords = this.resolvePointCoords(geom);

    coords.forEach((coord, pointIndex) => {
      this.updateSinglePointFeature({
        feature,
        coord,
        pointIndex,
        idx,
        geomType: geom.type,
        lon0,
        lat0,
        textFocusPoint,
        seen,
        colorHex,
        radiusMeters,
        elevationMeters,
        textValue,
        textSize,
      });
    });
  }

  private resolvePointStyle(feature: GeoJSONFeature): {
    colorHex: string;
    radiusMeters: number;
    elevationMeters: number;
    textValue: string | null;
    textSize: number;
  } {
    return {
      colorHex: resolveColorHex(feature.properties),
      radiusMeters: resolveRadiusMeters(feature.properties),
      elevationMeters: resolvePointElevationMeters(feature.properties),
      textValue: resolveTextValue(feature.properties),
      textSize: resolveTextSize(feature.properties),
    };
  }

  private resolvePointCoords(geom: {
    type: 'Point' | 'MultiPoint';
    coordinates: GeoJSONPosition | GeoJSONMultiPoint;
  }): GeoJSONMultiPoint {
    return geom.type === 'Point'
      ? ([geom.coordinates as GeoJSONPosition] as GeoJSONMultiPoint)
      : (geom.coordinates as GeoJSONMultiPoint);
  }

  private updateSinglePointFeature(options: {
    feature: GeoJSONFeature;
    coord: GeoJSONPosition;
    pointIndex: number;
    idx: number;
    geomType: 'Point' | 'MultiPoint';
    lon0: number;
    lat0: number;
    textFocusPoint: ReturnType<GeoDataParser['findSceneFocusPoint']>;
    seen: Set<string>;
    colorHex: string;
    radiusMeters: number;
    elevationMeters: number;
    textValue: string | null;
    textSize: number;
  }): void {
    const {
      feature,
      coord,
      pointIndex,
      idx,
      geomType,
      lon0,
      lat0,
      textFocusPoint,
      seen,
      colorHex,
      radiusMeters,
      elevationMeters,
      textValue,
      textSize,
    } = options;
    const isText = Boolean(textValue);
    const featureKey = resolvePointFeatureKey(
      feature.properties,
      idx,
      geomType === 'MultiPoint' ? pointIndex : undefined,
      isText ? 'text' : 'circle',
    );
    seen.add(featureKey);

    const existingMesh = this.ctx.meshByFeatureKey.get(featureKey);
    if (
      this.shouldHideTextMesh({
        isText,
        textFocusPoint,
        coord,
        lon0,
        lat0,
        existingMesh,
      })
    ) {
      return;
    }

    if (!existingMesh) {
      const mesh = this.createPointMesh({
        isText,
        coord,
        lon0,
        lat0,
        textValue,
        textSize,
        elevationMeters,
        colorHex,
        radiusMeters,
      });
      if (!mesh) return;
      this.ctx.meshByFeatureKey.set(featureKey, mesh);

      const label = this.getPointMeshLabel(feature, isText, textValue);
      this.ctx.interactionManager.registerMesh(mesh, label, feature.properties ?? undefined);
      return;
    }

    this.refreshPointMesh({
      mesh: existingMesh,
      isText,
      coord,
      radiusMeters,
      elevationMeters,
      colorHex,
    });
  }

  private shouldHideTextMesh(options: {
    isText: boolean;
    textFocusPoint: ReturnType<GeoDataParser['findSceneFocusPoint']>;
    coord: GeoJSONPosition;
    lon0: number;
    lat0: number;
    existingMesh: Mesh | undefined;
  }): boolean {
    const { isText, textFocusPoint, coord, lon0, lat0, existingMesh } = options;
    if (!isText || !textFocusPoint) return false;
    const point = this.ctx.geoDataParser.getWorldPoint(coord, lon0, lat0);
    if (point) return false;
    if (existingMesh && !existingMesh.isDisposed()) {
      existingMesh.setEnabled(false);
    }
    return true;
  }

  private createPointMesh(options: {
    isText: boolean;
    coord: GeoJSONPosition;
    lon0: number;
    lat0: number;
    textValue: string | null;
    textSize: number;
    elevationMeters: number;
    colorHex: string;
    radiusMeters: number;
  }): Mesh | null {
    const {
      isText,
      coord,
      lon0,
      lat0,
      textValue,
      textSize,
      elevationMeters,
      colorHex,
      radiusMeters,
    } = options;
    return isText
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
  }

  private getPointMeshLabel(
    feature: GeoJSONFeature,
    isText: boolean,
    textValue: string | null,
  ): string {
    return (
      feature.properties?.name ??
      (isText
        ? (textValue ?? 'Label')
        : String(feature.properties?.radius ?? feature.properties?.vr_radius ?? 'Point'))
    );
  }

  private refreshPointMesh(options: {
    mesh: Mesh;
    isText: boolean;
    coord: GeoJSONPosition;
    radiusMeters: number;
    elevationMeters: number;
    colorHex: string;
  }): void {
    const { mesh, isText, coord, radiusMeters, elevationMeters, colorHex } = options;
    if (!isText) {
      this.ctx.materialFactory.applyColor(mesh, colorHex);
      this.ctx.materialFactory.applyRadius(mesh, radiusMeters);
    }
    if (Array.isArray(coord) && coord.length >= 2) {
      const baseY = this.ctx.sampleTerrainScaled(coord[0], coord[1]);
      const y = baseY + Math.max(0.01, radiusMeters) + Math.max(0, elevationMeters);
      mesh.position.y = y;
    }
    mesh.setEnabled(true);
  }

  private parseGeoJSONInput(
    data: unknown,
  ): { list: GeoJSONFeature[]; lon0: number; lat0: number } | null {
    const { list, lon0, lat0 } = this.ctx.geoDataParser.parseGeoJSON(data);
    if (!list || list.length === 0 || lon0 === null || lat0 === null) return null;
    return { list: list, lon0, lat0 };
  }

  private computeWorldOffset(list: GeoJSONFeature[], lon0: number, lat0: number): Vector3 | null {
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
        const centroid = this.computeRingCentroid(ring0, lon0, lat0);
        if (centroid) {
          sum.addInPlace(centroid);
          count += 1;
        }
        return;
      }

      if (geom.type === 'Point') {
        const coord = geom.coordinates as GeoJSONPosition;
        const point = this.getWorldPointFromCoord(coord, lon0, lat0);
        if (!point) return;
        sum.addInPlace(point);
        count += 1;
        return;
      }

      if (geom.type === 'MultiPoint') {
        const coords = geom.coordinates as GeoJSONMultiPoint;
        if (!Array.isArray(coords) || coords.length === 0) return;
        coords.forEach((coord) => {
          const point = this.getWorldPointFromCoord(coord, lon0, lat0);
          if (!point) return;
          sum.addInPlace(point);
          count += 1;
        });
      }
    });

    if (count === 0) return null;

    const centroidWorld = sum.scale(1 / count);
    return centroidWorld.clone().negate();
  }

  private getWorldPointFromCoord(
    coord: GeoJSONPosition,
    lon0: number,
    lat0: number,
  ): Vector3 | null {
    if (!Array.isArray(coord) || coord.length < 2) return null;
    const point = this.ctx.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
    if (!Number.isNaN(point.x) && !Number.isNaN(point.z)) {
      return new Vector3(point.x, 0, point.z);
    }
    return null;
  }

  private computeRingCentroid(ring: GeoJSONPosition[], lon0: number, lat0: number): Vector3 | null {
    let cx = 0;
    let cz = 0;
    let ptsCount = 0;
    for (const coord of ring) {
      const point = this.getWorldPointFromCoord(coord, lon0, lat0);
      if (!point) continue;
      cx += point.x;
      cz += point.z;
      ptsCount += 1;
    }
    if (ptsCount === 0) return null;
    return new Vector3(cx / ptsCount, 0, cz / ptsCount);
  }

  private resetSceneMeshes(): void {
    this.ctx.obstacleMeshes.forEach((m) => {
      if (!m.isDisposed()) m.dispose();
    });
    this.ctx.obstacleMeshes.length = 0;
    this.ctx.meshByFeatureKey.clear();
  }

  private async applyTerrain(data: unknown, lon0: number, lat0: number): Promise<void> {
    const shouldUseTerrain =
      this.ctx.enableTerrain &&
      this.ctx.getFloorMode() !== 'tiles' &&
      this.ctx.getXRMode() !== 'ar';

    if (shouldUseTerrain) {
      const geojsonData = data as GeoJSON.FeatureCollection;
      await this.ctx.buildTerrain(geojsonData, lon0, lat0);
      return;
    }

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

  private buildMeshesAndBounds(list: GeoJSONFeature[], lon0: number, lat0: number): BBox | null {
    let globalMinX = Number.POSITIVE_INFINITY;
    let globalMaxX = Number.NEGATIVE_INFINITY;
    let globalMinZ = Number.POSITIVE_INFINITY;
    let globalMaxZ = Number.NEGATIVE_INFINITY;

    const textFocusPoint = this.ctx.geoDataParser.findSceneFocusPoint(list, lon0, lat0);

    list.forEach((feature, idx) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
        const bbox = this.addPolygonMeshAndBounds(
          feature,
          {
            type: geom.type,
            coordinates: geom.coordinates as GeoJSONPolygon | GeoJSONMultiPolygon,
          },
          idx,
          lon0,
          lat0,
        );
        if (!bbox) return;
        globalMinX = Math.min(globalMinX, bbox.minX);
        globalMaxX = Math.max(globalMaxX, bbox.maxX);
        globalMinZ = Math.min(globalMinZ, bbox.minZ);
        globalMaxZ = Math.max(globalMaxZ, bbox.maxZ);
        return;
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        this.addPointMeshesAndBounds({
          feature,
          geom: {
            type: geom.type,
            coordinates: geom.coordinates as GeoJSONPosition | GeoJSONMultiPoint,
          },
          idx,
          lon0,
          lat0,
          textFocusPoint,
          onBounds: (bounds) => {
            globalMinX = Math.min(globalMinX, bounds.minX);
            globalMaxX = Math.max(globalMaxX, bounds.maxX);
            globalMinZ = Math.min(globalMinZ, bounds.minZ);
            globalMaxZ = Math.max(globalMaxZ, bounds.maxZ);
          },
        });
      }
    });

    const hasValidBounds =
      globalMinX !== Number.POSITIVE_INFINITY &&
      globalMaxX !== Number.NEGATIVE_INFINITY &&
      globalMinZ !== Number.POSITIVE_INFINITY &&
      globalMaxZ !== Number.NEGATIVE_INFINITY;

    return hasValidBounds
      ? { minX: globalMinX, maxX: globalMaxX, minZ: globalMinZ, maxZ: globalMaxZ }
      : null;
  }

  private resetCameraPosition(): void {
    const cam = this.ctx.cameraManager.current.camera;
    cam.position.set(0, 1.7, 0);
  }

  private addPolygonMeshAndBounds(
    feature: GeoJSONFeature,
    geom: { type: 'Polygon' | 'MultiPolygon'; coordinates: GeoJSONPolygon | GeoJSONMultiPolygon },
    idx: number,
    lon0: number,
    lat0: number,
  ): BBox | null {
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
    if (!result) return null;

    const featureKey = resolveFeatureKey(feature.properties, idx);
    this.ctx.meshByFeatureKey.set(featureKey, result.mesh);

    const label =
      feature.properties?.name ??
      String(feature.properties?.height ?? feature.properties?.vr_height ?? 'Building');

    this.ctx.interactionManager.registerMesh(result.mesh, label, feature.properties ?? undefined);

    return result.bbox;
  }

  private addPointMeshesAndBounds(options: {
    feature: GeoJSONFeature;
    geom: { type: 'Point' | 'MultiPoint'; coordinates: GeoJSONPosition | GeoJSONMultiPoint };
    idx: number;
    lon0: number;
    lat0: number;
    textFocusPoint: ReturnType<GeoDataParser['findSceneFocusPoint']>;
    onBounds: (bounds: { minX: number; maxX: number; minZ: number; maxZ: number }) => void;
  }): void {
    const { feature, geom, idx, lon0, lat0, textFocusPoint, onBounds } = options;
    const colorHex = resolveColorHex(feature.properties);
    const radiusMeters = resolveRadiusMeters(feature.properties);
    const elevationMeters = resolvePointElevationMeters(feature.properties);
    const textValue = resolveTextValue(feature.properties);
    const textSize = resolveTextSize(feature.properties);
    const coords: GeoJSONMultiPoint =
      geom.type === 'Point'
        ? ([geom.coordinates as GeoJSONPosition] as GeoJSONMultiPoint)
        : (geom.coordinates as GeoJSONMultiPoint);

    coords.forEach((coord, pointIndex) => {
      const bounds = this.addPointMeshAndBounds({
        feature,
        coord,
        pointIndex,
        idx,
        geomType: geom.type,
        lon0,
        lat0,
        textFocusPoint,
        colorHex,
        radiusMeters,
        elevationMeters,
        textValue,
        textSize,
      });
      if (bounds) {
        onBounds(bounds);
      }
    });
  }

  private addPointMeshAndBounds(options: {
    feature: GeoJSONFeature;
    coord: GeoJSONPosition;
    pointIndex: number;
    idx: number;
    geomType: 'Point' | 'MultiPoint';
    lon0: number;
    lat0: number;
    textFocusPoint: ReturnType<GeoDataParser['findSceneFocusPoint']>;
    colorHex: string;
    radiusMeters: number;
    elevationMeters: number;
    textValue: string | null;
    textSize: number;
  }): { minX: number; maxX: number; minZ: number; maxZ: number } | null {
    const {
      feature,
      coord,
      pointIndex,
      idx,
      geomType,
      lon0,
      lat0,
      textFocusPoint,
      colorHex,
      radiusMeters,
      elevationMeters,
      textValue,
      textSize,
    } = options;

    const isText = Boolean(textValue);
    if (isText && textFocusPoint) {
      const point = this.ctx.geoDataParser.getWorldPoint(coord, lon0, lat0);
      if (!point) return null;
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
    if (!mesh) return null;

    const featureKey = resolvePointFeatureKey(
      feature.properties,
      idx,
      geomType === 'MultiPoint' ? pointIndex : undefined,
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
    return {
      minX: mesh.position.x - radius,
      maxX: mesh.position.x + radius,
      minZ: mesh.position.z - radius,
      maxZ: mesh.position.z + radius,
    };
  }

  private updateFloorVisibility(): void {
    const floorMesh = SceneBuilder.floor?.mesh ?? null;
    if (this.ctx.getHeightmapResult() && floorMesh) {
      try {
        floorMesh.isVisible = false;
        floorMesh.setEnabled(false);
      } catch {
        // ignore
      }
      return;
    }

    if (floorMesh) {
      try {
        floorMesh.setEnabled(true);
        floorMesh.isVisible = true;
      } catch {
        // ignore
      }
    }
  }
}
