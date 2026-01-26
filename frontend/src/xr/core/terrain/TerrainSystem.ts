import {
  Color3,
  HemisphericLight,
  Mesh,
  Observer,
  StandardMaterial,
  Vector3,
  VertexData,
} from '@babylonjs/core';
import type { Scene, TransformNode } from '@babylonjs/core';
import { convertLonLatToWorld as convertLonLatToWorldBasic } from '../geo/GeoMath';
import { createTerrainMapOverlay } from './GroundWithMapTiles';
import { getTerrainHeightmap, type HeightmapResult } from './TerrainHeightmapProvider';
import { SemanticClassifier } from './SemanticClassifier';
import { SimpleWaterLayer } from './SimpleWaterLayer';
import type { LonLatBounds } from '../geo/GeoTypes';

type XRMode = 'vr' | 'ar' | 'none';

export default class TerrainSystem {
  private readonly scene: Scene;
  private readonly contentRoot: TransformNode;
  private readonly obstacleMeshes: Mesh[];
  private readonly getWorldOffset: () => Vector3 | null;
  private readonly getXRMode: () => XRMode;
  private readonly ensureSceneFog: () => void;
  private readonly onPendingTileLoadDelta: (delta: number) => void;
  private readonly onPendingTileLoadCheck: () => void;
  private readonly getOverlayCameraPosition: () => Vector3 | null;
  private readonly getContentScale: () => number;
  private readonly onFallbackToBasicFloor: () => void;
  private readonly terrainHeightScale: number;

  private heightmapResult: HeightmapResult | null = null;
  private waterLayer: SimpleWaterLayer | null = null;
  private terrainMesh: Mesh | null = null;
  private terrainOffsetRaw: number | null = null;

  private terrainMapOverlay: Mesh | null = null;
  private terrainMapOverlayDetail: Mesh | null = null;
  private terrainMapOverlayRequestId = 0;
  private terrainMapOverlayDetailObserver: Observer<Scene> | null = null;
  private terrainMapOverlayDetailCenter: Vector3 | null = null;
  private terrainMapOverlayDetailSize: { width: number; height: number } | null = null;

  constructor(options: {
    scene: Scene;
    contentRoot: TransformNode;
    obstacleMeshes: Mesh[];
    getWorldOffset: () => Vector3 | null;
    getXRMode: () => XRMode;
    ensureSceneFog: () => void;
    onPendingTileLoadDelta: (delta: number) => void;
    onPendingTileLoadCheck: () => void;
    getOverlayCameraPosition: () => Vector3 | null;
    getContentScale: () => number;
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
    this.getOverlayCameraPosition = options.getOverlayCameraPosition;
    this.getContentScale = options.getContentScale;
    this.onFallbackToBasicFloor = options.onFallbackToBasicFloor;
    this.terrainHeightScale = options.terrainHeightScale;
  }

  public getHeightmapResult(): HeightmapResult | null {
    return this.heightmapResult;
  }

  public setHeightmapResult(result: HeightmapResult | null): void {
    this.heightmapResult = result;
  }

  public getWaterLayer(): SimpleWaterLayer | null {
    return this.waterLayer;
  }

  public setWaterLayer(layer: SimpleWaterLayer | null): void {
    this.waterLayer = layer;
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

    if (this.waterLayer) {
      try {
        this.waterLayer.dispose();
      } catch {
        // ignore
      }
      this.waterLayer = null;
    }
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

      this.heightmapResult = await getTerrainHeightmap(geojson);
      const heightmapResult = this.heightmapResult;
      if (!heightmapResult) return;

      const { heightData, width, height, metersPerPixel, bounds } = heightmapResult;

      let minRaw = Infinity;
      let maxRaw = -Infinity;
      for (let i = 0; i < heightData.length; i += 1) {
        const v = heightData[i];
        if (v < minRaw) minRaw = v;
        if (v > maxRaw) maxRaw = v;
      }

      const hasHeights = Number.isFinite(minRaw) && Number.isFinite(maxRaw);
      if (!hasHeights) return;

      const buildingPolygons = SemanticClassifier.convertGeoJSONPolygonsToWorldSpace(
        geojson.features ?? [],
        lon0,
        lat0,
        this.getWorldOffset(),
      );

      SemanticClassifier.buildSpatialGrid(buildingPolygons);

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
      this.terrainOffsetRaw = offset;

      const totalWidthMeters = width * metersPerPixel;
      const totalHeightMeters = height * metersPerPixel;
      const halfW = totalWidthMeters / 2;
      const halfH = totalHeightMeters / 2;

      let waterYMin = Infinity;
      let waterYMax = -Infinity;
      let hasWater = false;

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

          const semanticType = SemanticClassifier.classifyPoint(x, z, buildingPolygons, 50);
          const heightNormalized = (raw - minRaw) / (maxRaw - minRaw);
          const semanticColor = SemanticClassifier.getSemanticColor(semanticType, heightNormalized);

          if (semanticType === 'WATER') {
            hasWater = true;
            if (y < waterYMin) waterYMin = y;
            if (y > waterYMax) waterYMax = y;
          }

          colors[vi * 4 + 0] = semanticColor.r;
          colors[vi * 4 + 1] = semanticColor.g;
          colors[vi * 4 + 2] = semanticColor.b;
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

      const terrainMesh = new Mesh('terrain', this.scene);
      const vdata = new VertexData();
      vdata.positions = positions;
      vdata.indices = indices;
      const normals: number[] = [];
      VertexData.ComputeNormals(positions, indices, normals);
      vdata.normals = normals;
      vdata.colors = colors;
      vdata.uvs = uvs;
      vdata.applyToMesh(terrainMesh, true);

      const centerLon = (bounds.minLon + bounds.maxLon) / 2;
      const centerLat = (bounds.minLat + bounds.maxLat) / 2;
      const centerWorld = convertLonLatToWorldBasic(centerLon, centerLat, lon0, lat0);
      const offsetWorld = this.getWorldOffset();
      if (offsetWorld) centerWorld.addInPlace(offsetWorld);
      terrainMesh.position = new Vector3(centerWorld.x, -0.1, centerWorld.z);
      terrainMesh.parent = this.contentRoot;
      terrainMesh.checkCollisions = true;
      terrainMesh.receiveShadows = true;
      terrainMesh.isPickable = false;

      const terrainMat = new StandardMaterial('terrainMat', this.scene);

      terrainMat.diffuseColor = Color3.White();
      terrainMat.specularColor = new Color3(0, 0, 0);
      terrainMat.useVertexColors = true;
      terrainMat.alpha = 1.0;
      terrainMat.backFaceCulling = false;
      terrainMesh.material = terrainMat;

      if (this.scene.lights.length === 0) {
        const hemi = new HemisphericLight('terrainHemiLight', new Vector3(0, 1, 0), this.scene);
        hemi.intensity = 0.9;
      }

      if (hasWater && waterYMin !== Infinity) {
        const waterY = (waterYMin + waterYMax) / 2;
        this.waterLayer ??= new SimpleWaterLayer();
        const waterMesh = this.waterLayer.create(this.scene, {
          height: totalHeightMeters,
          width: totalWidthMeters,
          depth: totalHeightMeters,
          posX: centerWorld.x,
          posY: waterY - 0.05,
          posZ: centerWorld.z,
        });
        waterMesh.parent = this.contentRoot;
        this.obstacleMeshes.push(waterMesh);
      }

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
          worldCenterXZ: { x: centerWorld.x, z: centerWorld.z },
          worldSizeMeters: { width: totalWidthMeters, height: totalHeightMeters },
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
    this.createMapOverlays({
      ...options,
      debugLabelBase: 'xr-tiles-floor-overlay',
      debugLabelDetail: 'xr-tiles-floor-overlay-detail',
    });
  }

  private createMapOverlays(options: {
    bounds: LonLatBounds;
    worldCenterXZ: { x: number; z: number };
    worldSizeMeters: { width: number; height: number };
    debugLabelBase?: string;
    debugLabelDetail?: string;
  }): void {
    const { bounds, worldCenterXZ, worldSizeMeters } = options;
    const debugLabelBase = options.debugLabelBase ?? 'xr-terrain-map-overlay';
    const debugLabelDetail = options.debugLabelDetail ?? 'xr-terrain-map-overlay-detail';
    const overlayRequestId = (this.terrainMapOverlayRequestId += 1);
    try {
      this.disposeTerrainMapOverlays();

      const detailScale = 0.45;
      const centerLon = (bounds.minLon + bounds.maxLon) / 2;
      const centerLat = (bounds.minLat + bounds.maxLat) / 2;
      const spanLon = (bounds.maxLon - bounds.minLon) * detailScale;
      const spanLat = (bounds.maxLat - bounds.minLat) * detailScale;
      const detailBounds = {
        minLon: centerLon - spanLon / 2,
        maxLon: centerLon + spanLon / 2,
        minLat: centerLat - spanLat / 2,
        maxLat: centerLat + spanLat / 2,
      };
      const detailWorldSize = {
        width: worldSizeMeters.width * detailScale,
        height: worldSizeMeters.height * detailScale,
      };

      this.onPendingTileLoadDelta(2);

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
        y: -0.095,
        maxTextureSizePx: 3072,
        tileSizePx: 256,
        maxTilesPerAxis: 12,
        anisotropyLevel: 8,
        zOffset: -2,
        debugLabel: debugLabelBase,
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

      createTerrainMapOverlay({
        scene: this.scene,
        style: '/data/map_style.json',
        bounds: detailBounds,
        worldCenterXZ,
        worldSizeMeters: detailWorldSize,
        y: -0.094,
        maxTextureSizePx: 4096,
        tileSizePx: 256,
        maxTilesPerAxis: 8,
        anisotropyLevel: 16,
        zOffset: -3,
        debugLabel: debugLabelDetail,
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
          this.terrainMapOverlayDetail = overlay;
          this.terrainMapOverlayDetailCenter = new Vector3(
            worldCenterXZ.x,
            -0.094,
            worldCenterXZ.z,
          );
          this.terrainMapOverlayDetailSize = {
            width: detailWorldSize.width,
            height: detailWorldSize.height,
          };
          this.obstacleMeshes.push(overlay);
          this.attachTerrainMapOverlayDetailObserver();
          this.updateTerrainMapOverlayDetailVisibility();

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
    if (this.terrainMapOverlayDetail && !this.terrainMapOverlayDetail.isDisposed()) {
      try {
        this.terrainMapOverlayDetail.dispose();
      } catch {
        // ignore
      }
    }
    this.terrainMapOverlay = null;
    this.terrainMapOverlayDetail = null;
    this.terrainMapOverlayDetailCenter = null;
    this.terrainMapOverlayDetailSize = null;
    if (this.terrainMapOverlayDetailObserver) {
      this.scene.onBeforeRenderObservable.remove(this.terrainMapOverlayDetailObserver);
      this.terrainMapOverlayDetailObserver = null;
    }
  }

  private updateTerrainMapOverlayDetailVisibility(): void {
    if (!this.terrainMapOverlayDetail || !this.terrainMapOverlayDetailCenter) return;
    const pos = this.getOverlayCameraPosition();
    if (!pos) return;

    const dx = pos.x - this.terrainMapOverlayDetailCenter.x;
    const dz = pos.z - this.terrainMapOverlayDetailCenter.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    const scale = this.getContentScale();
    const size = this.terrainMapOverlayDetailSize;
    const base = size ? Math.max(size.width, size.height) : 1;
    const maxDistance = base * scale * 0.7;

    const shouldShow = dist <= maxDistance;
    this.terrainMapOverlayDetail.setEnabled(shouldShow);
    this.terrainMapOverlayDetail.isVisible = shouldShow;
  }

  private attachTerrainMapOverlayDetailObserver(): void {
    if (this.terrainMapOverlayDetailObserver) return;
    this.terrainMapOverlayDetailObserver = this.scene.onBeforeRenderObservable.add(() => {
      this.updateTerrainMapOverlayDetailVisibility();
    });
  }
}
