// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import {
  Color3,
  HemisphericLight,
  Mesh,
  StandardMaterial,
  Vector3,
  VertexData,
} from '@babylonjs/core';
import type { Scene, TransformNode } from '@babylonjs/core';
import { convertLonLatToWorld as convertLonLatToWorldBasic } from '../geo/GeoMath';
import { createTerrainMapOverlay } from './GroundWithMapTiles';
import { getTerrainHeightmap, type HeightmapResult } from './TerrainHeightmapProvider';
import type { LonLatBounds } from '../geo/GeoTypes';

type XRMode = 'vr' | 'ar' | 'none';

export default class TerrainSystem {
  // Temporary: bypass tile limits in AR to debug mismatched tiles.
  private static readonly AR_SKIP_TILE_FILTERS = true;
  private readonly scene: Scene;
  private readonly contentRoot: TransformNode;
  private readonly obstacleMeshes: Mesh[];
  private readonly getWorldOffset: () => Vector3 | null;
  private readonly getXRMode: () => XRMode;
  private readonly ensureSceneFog: () => void;
  private readonly onPendingTileLoadDelta: (delta: number) => void;
  private readonly onPendingTileLoadCheck: () => void;
  private readonly onFallbackToBasicFloor: () => void;
  private readonly terrainHeightScale: number;

  private heightmapResult: HeightmapResult | null = null;
  private terrainMesh: Mesh | null = null;
  private terrainOffsetRaw: number | null = null;

  private terrainMapOverlay: Mesh | null = null;
  private terrainMapOverlayRequestId = 0;

  constructor(options: {
    scene: Scene;
    contentRoot: TransformNode;
    obstacleMeshes: Mesh[];
    getWorldOffset: () => Vector3 | null;
    getXRMode: () => XRMode;
    ensureSceneFog: () => void;
    onPendingTileLoadDelta: (delta: number) => void;
    onPendingTileLoadCheck: () => void;
    onFallbackToBasicFloor: () => void;
    terrainHeightScale: number;
  }) {
    this.scene = options.scene;
    this.contentRoot = options.contentRoot;
    this.obstacleMeshes = options.obstacleMeshes;
    this.getWorldOffset = options.getWorldOffset;
    this.getXRMode = options.getXRMode;
    this.ensureSceneFog = options.ensureSceneFog;
    this.onPendingTileLoadDelta = options.onPendingTileLoadDelta;
    this.onPendingTileLoadCheck = options.onPendingTileLoadCheck;
    this.onFallbackToBasicFloor = options.onFallbackToBasicFloor;
    this.terrainHeightScale = options.terrainHeightScale;
  }

  public getHeightmapResult(): HeightmapResult | null {
    return this.heightmapResult;
  }

  public setHeightmapResult(result: HeightmapResult | null): void {
    this.heightmapResult = result;
  }

  public getTerrainMesh(): Mesh | null {
    return this.terrainMesh;
  }

  public setTerrainMesh(mesh: Mesh | null): void {
    this.terrainMesh = mesh;
  }

  public hasTerrain(): boolean {
    return Boolean(this.heightmapResult && this.terrainMesh);
  }

  public invalidateMapOverlays(): void {
    this.terrainMapOverlayRequestId += 1;
    this.disposeTerrainMapOverlays();
  }

  public disposeTerrain(): void {
    if (this.terrainMesh && !this.terrainMesh.isDisposed()) {
      try {
        this.terrainMesh.dispose();
      } catch {
        // ignore
      }
    }
    this.terrainMesh = null;
    this.heightmapResult = null;
    this.terrainOffsetRaw = null;
  }

  public disposeAll(): void {
    this.invalidateMapOverlays();
    this.disposeTerrain();
  }

  public async buildTerrain(
    geojson: GeoJSON.FeatureCollection,
    lon0: number,
    lat0: number,
  ): Promise<void> {
    try {
      if (!geojson.features || geojson.features.length === 0) {
        return;
      }

      const heightmapResult = await this.loadHeightmap(geojson);
      if (!heightmapResult) return;

      const { heightData, width, height, metersPerPixel, bounds } = heightmapResult;

      const heightRange = this.getHeightRange(heightData);
      if (!heightRange) return;

      const terrainGrid = this.buildTerrainGrid(
        heightData,
        width,
        height,
        metersPerPixel,
        heightRange,
      );
      if (!terrainGrid) return;

      this.terrainOffsetRaw = terrainGrid.offset;

      const terrainMesh = this.createTerrainMesh(terrainGrid);
      const worldCenter = this.getWorldCenter(bounds, lon0, lat0);
      this.configureTerrainMesh(terrainMesh, worldCenter);
      this.applyTerrainMaterial(terrainMesh);

      this.ensureSceneFog();

      this.obstacleMeshes.push(terrainMesh);
      this.terrainMesh = terrainMesh;

      if (this.getXRMode() !== 'ar') {
        this.createMapOverlays({
          bounds: {
            minLon: bounds.minLon,
            minLat: bounds.minLat,
            maxLon: bounds.maxLon,
            maxLat: bounds.maxLat,
          },
          worldCenterXZ: { x: worldCenter.x, z: worldCenter.z },
          worldSizeMeters: {
            width: terrainGrid.totalWidthMeters,
            height: terrainGrid.totalHeightMeters,
          },
        });
      }
    } catch {
      this.onFallbackToBasicFloor();
    }
  }

  public sampleTerrainRaw(lon: number, lat: number): number | null {
    if (!this.heightmapResult) return null;
    const { bounds, width, height, heightData } = this.heightmapResult;
    if (!bounds) return null;

    const { minLon, maxLon, minLat, maxLat } = bounds;
    if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) return null;

    const fx = ((lon - minLon) / (maxLon - minLon)) * (width - 1);
    const fy = ((maxLat - lat) / (maxLat - minLat)) * (height - 1);

    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(x0 + 1, width - 1);
    const y1 = Math.min(y0 + 1, height - 1);

    const h00 = heightData[y0 * width + x0];
    const h10 = heightData[y0 * width + x1];
    const h01 = heightData[y1 * width + x0];
    const h11 = heightData[y1 * width + x1];

    const tx = fx - x0;
    const ty = fy - y0;
    const h0 = h00 * (1 - tx) + h10 * tx;
    const h1 = h01 * (1 - tx) + h11 * tx;
    return h0 * (1 - ty) + h1 * ty;
  }

  public sampleTerrainScaled(lon: number, lat: number): number {
    const raw = this.sampleTerrainRaw(lon, lat);
    if (raw === null || this.terrainOffsetRaw === null) return 0;
    return (raw - this.terrainOffsetRaw) * this.terrainHeightScale;
  }

  public createFloorOverlays(options: {
    bounds: LonLatBounds;
    worldCenterXZ: { x: number; z: number };
    worldSizeMeters: { width: number; height: number };
  }): void {
    const skipTileFilters = this.getXRMode() === 'ar' && TerrainSystem.AR_SKIP_TILE_FILTERS;

    this.createMapOverlays({
      ...options,
      debugLabelBase: 'xr-tiles-floor-overlay',
      debugLabelDetail: 'xr-tiles-floor-overlay-detail',
      rasterScale: skipTileFilters ? 1 : undefined,
      skipMaxTilesLimit: skipTileFilters,
    });
  }

  private createMapOverlays(options: {
    bounds: LonLatBounds;
    worldCenterXZ: { x: number; z: number };
    worldSizeMeters: { width: number; height: number };
    debugLabelBase?: string;
    debugLabelDetail?: string;
    rasterScale?: number;
    skipMaxTilesLimit?: boolean;
  }): void {
    const { bounds, worldCenterXZ, worldSizeMeters } = options;
    const debugLabelDetail = options.debugLabelDetail ?? 'xr-terrain-map-overlay-detail';
    const overlayRequestId = (this.terrainMapOverlayRequestId += 1);
    try {
      this.disposeTerrainMapOverlays();

      this.onPendingTileLoadDelta(1);

      createTerrainMapOverlay({
        scene: this.scene,
        style: '/data/map_style.json',
        bounds: {
          minLon: bounds.minLon,
          minLat: bounds.minLat,
          maxLon: bounds.maxLon,
          maxLat: bounds.maxLat,
        },
        worldCenterXZ,
        worldSizeMeters,
        y: -0.094,
        maxTextureSizePx: 8192,
        tileSizePx: 512,
        maxTilesPerAxis: 10,
        anisotropyLevel: 16,
        zOffset: -3,
        debugLabel: debugLabelDetail,
        rasterScale: options.rasterScale ?? 2,
        skipMaxTilesLimit: options.skipMaxTilesLimit,
      })
        .then((overlay) => {
          if (!overlay) {
            this.onPendingTileLoadDelta(-1);
            this.onPendingTileLoadCheck();
            return;
          }
          if (overlayRequestId !== this.terrainMapOverlayRequestId) {
            try {
              overlay.dispose();
            } catch {
              // ignore
            }
            this.onPendingTileLoadDelta(-1);
            this.onPendingTileLoadCheck();
            return;
          }

          overlay.parent = this.contentRoot;
          this.terrainMapOverlay = overlay;
          this.obstacleMeshes.push(overlay);

          this.onPendingTileLoadDelta(-1);
          this.onPendingTileLoadCheck();
        })
        .catch(() => {
          this.onPendingTileLoadDelta(-1);
          this.onPendingTileLoadCheck();
        });
    } catch {
      // ignore
    }
  }

  private disposeTerrainMapOverlays(): void {
    if (this.terrainMapOverlay && !this.terrainMapOverlay.isDisposed()) {
      try {
        this.terrainMapOverlay.dispose();
      } catch {
        // ignore
      }
    }
    this.terrainMapOverlay = null;
  }

  private async loadHeightmap(geojson: GeoJSON.FeatureCollection): Promise<HeightmapResult | null> {
    this.heightmapResult = await getTerrainHeightmap(geojson);
    return this.heightmapResult;
  }

  private getHeightRange(
    heightData: Float32Array | number[],
  ): { minRaw: number; maxRaw: number } | null {
    let minRaw = Infinity;
    let maxRaw = -Infinity;
    for (const v of heightData) {
      if (v < minRaw) minRaw = v;
      if (v > maxRaw) maxRaw = v;
    }
    if (!Number.isFinite(minRaw) || !Number.isFinite(maxRaw)) return null;
    return { minRaw, maxRaw };
  }

  private buildTerrainGrid(
    heightData: Float32Array | number[],
    width: number,
    height: number,
    metersPerPixel: number,
    heightRange: { minRaw: number; maxRaw: number },
  ): {
    positions: number[];
    colors: number[];
    uvs: number[];
    indices: number[];
    offset: number;
    totalWidthMeters: number;
    totalHeightMeters: number;
  } | null {
    const target = 128;
    const step = Math.max(1, Math.ceil(Math.max(width, height) / target));
    const wS = Math.floor(width / step);
    const hS = Math.floor(height / step);

    const positions: number[] = new Array(wS * hS * 3);
    const colors: number[] = new Array(wS * hS * 4);
    const uvs: number[] = new Array(wS * hS * 2);
    const indices: number[] = [];

    const uvRepeatMeters = 4;

    const centerRaw = heightData[Math.floor(height / 2) * width + Math.floor(width / 2)];
    const offset = centerRaw;

    const totalWidthMeters = width * metersPerPixel;
    const totalHeightMeters = height * metersPerPixel;
    const halfW = totalWidthMeters / 2;
    const halfH = totalHeightMeters / 2;

    const { minRaw, maxRaw } = heightRange;

    for (let j = 0; j < hS; j += 1) {
      for (let i = 0; i < wS; i += 1) {
        const srcX = i * step;
        const srcY = j * step;
        const idxSrc = srcY * width + srcX;
        const raw = heightData[idxSrc];
        const centered = raw - offset;
        const y = centered * this.terrainHeightScale;

        const x = i * step * metersPerPixel - halfW + step * metersPerPixel * 0.5;
        const z = j * step * metersPerPixel - halfH + step * metersPerPixel * 0.5;

        const vi = j * wS + i;
        positions[vi * 3 + 0] = x;
        positions[vi * 3 + 1] = y;
        positions[vi * 3 + 2] = z;

        uvs[vi * 2 + 0] = (x / uvRepeatMeters) % 1.0;
        uvs[vi * 2 + 1] = (z / uvRepeatMeters) % 1.0;

        const heightNormalized = maxRaw === minRaw ? 0 : (raw - minRaw) / (maxRaw - minRaw);
        const shade = Math.max(0, Math.min(1, 0.25 + heightNormalized * 0.5));

        colors[vi * 4 + 0] = shade;
        colors[vi * 4 + 1] = shade;
        colors[vi * 4 + 2] = shade;
        colors[vi * 4 + 3] = 1.0;
      }
    }

    for (let j = 0; j < hS - 1; j += 1) {
      for (let i = 0; i < wS - 1; i += 1) {
        const i0 = j * wS + i;
        const i1 = i0 + 1;
        const i2 = (j + 1) * wS + i;
        const i3 = i2 + 1;
        indices.push(i0, i1, i3, i0, i3, i2);
      }
    }

    return {
      positions,
      colors,
      uvs,
      indices,
      offset,
      totalWidthMeters,
      totalHeightMeters,
    };
  }

  private createTerrainMesh(grid: {
    positions: number[];
    colors: number[];
    uvs: number[];
    indices: number[];
  }): Mesh {
    const terrainMesh = new Mesh('terrain', this.scene);
    const vdata = new VertexData();
    vdata.positions = grid.positions;
    vdata.indices = grid.indices;
    const normals: number[] = [];
    VertexData.ComputeNormals(grid.positions, grid.indices, normals);
    vdata.normals = normals;
    vdata.colors = grid.colors;
    vdata.uvs = grid.uvs;
    vdata.applyToMesh(terrainMesh, true);
    return terrainMesh;
  }

  private getWorldCenter(bounds: LonLatBounds, lon0: number, lat0: number): Vector3 {
    const centerLon = (bounds.minLon + bounds.maxLon) / 2;
    const centerLat = (bounds.minLat + bounds.maxLat) / 2;
    const centerWorld = convertLonLatToWorldBasic(centerLon, centerLat, lon0, lat0);
    const offsetWorld = this.getWorldOffset();
    if (offsetWorld) centerWorld.addInPlace(offsetWorld);
    return centerWorld;
  }

  private configureTerrainMesh(terrainMesh: Mesh, centerWorld: Vector3): void {
    terrainMesh.position = new Vector3(centerWorld.x, -0.1, centerWorld.z);
    terrainMesh.parent = this.contentRoot;
    terrainMesh.checkCollisions = true;
    terrainMesh.receiveShadows = true;
    terrainMesh.isPickable = false;
  }

  private applyTerrainMaterial(terrainMesh: Mesh): void {
    const terrainMat = new StandardMaterial('terrainMat', this.scene);
    terrainMat.diffuseColor = Color3.White();
    terrainMat.specularColor = new Color3(0, 0, 0);
    (terrainMat as StandardMaterial & { useVertexColors?: boolean }).useVertexColors = true;
    terrainMat.alpha = 1.0;
    terrainMat.backFaceCulling = false;
    terrainMesh.material = terrainMat;

    if (this.scene.lights.length === 0) {
      const hemi = new HemisphericLight('terrainHemiLight', new Vector3(0, 1, 0), this.scene);
      hemi.intensity = 0.9;
    }
  }
}
