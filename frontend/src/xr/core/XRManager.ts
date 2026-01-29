// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import {
  Scene,
  Vector3,
  Color3,
  Mesh,
  MeshBuilder,
  StandardMaterial,
  Quaternion,
  TransformNode,
} from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import SceneBuilder from './SceneBuilder';
import CameraManager from './cameras/CameraManager';
import type { CameraMode } from './cameras/CameraManager';
import type { GISFloor } from './floor/GISFloor';
import InteractionManager from './interaction/InteractionManager';
import TerrainSystem from './terrain/TerrainSystem';
import CullingManager from './performance/CullingManager';
import VoiceRecognitionManager from './interaction/VoiceRecognitionManager';
import XRUIPanel from './ui/XRUIPanel';
import FeatureMaterialFactory from './render/FeatureMaterialFactory';
import FeatureRenderer from './render/FeatureRenderer';
import ARSessionController from './ar/ARSessionController';
import GeoDataParser from './geo/GeoDataParser';
import GeoDataController from './geo/GeoDataController';
import VRSessionController from './vr/VRSessionController';
import {
  computeWorldXZBoundsFromGeoBounds,
  convertLonLatToWorld as convertLonLatToWorldBasic,
  convertLonLatToWorldWebMercator,
} from './geo/GeoMath';
import type { BBox, LonLatBounds } from './geo/GeoTypes';

type XRSessionMode = 'immersive-vr' | 'immersive-ar';
type XRMode = 'vr' | 'ar' | 'none';
type FloorMode = 'basic' | 'bbox' | 'tiles';

const hasRotationQuaternion = (
  value: unknown,
): value is { rotationQuaternion: Quaternion | null } =>
  typeof value === 'object' && value !== null && 'rotationQuaternion' in value;

export default class XRManager {
  private readonly scene: Scene;
  private readonly cameraManager: CameraManager;
  private readonly interactionManager: InteractionManager;

  private static readonly ENABLE_TERRAIN = true;
  private static readonly TERRAIN_HEIGHT_SCALE = 1;
  private static readonly MAX_RENDER_DISTANCE = 5000;
  private static readonly TEXT_ELEVATION_BOOST = 1000;
  private static readonly TEXT_SIZE_SCALE = 750;
  private static readonly MAX_TEXT_MATERIALS = 200;
  private static readonly VR_WORLD_SCALE = 0.15;

  private floorMode: FloorMode = 'tiles';
  private bbox: BBox | null = null;
  private geoBounds: LonLatBounds | null = null;

  private readonly obstacleMeshes: Mesh[] = [];

  private xrHelper: WebXRDefaultExperience | null = null;
  private xrMode: XRMode = 'none';

  private centroid: Vector3 | null = null;
  private worldOffset: Vector3 | null = null;
  private originLon0: number | null = null;
  private originLat0: number | null = null;
  private readonly contentRoot: TransformNode;

  private readonly meshByFeatureKey: Map<string, Mesh> = new Map();
  private readonly cullingManager: CullingManager;
  private readonly materialFactory: FeatureMaterialFactory;
  private readonly featureRenderer: FeatureRenderer;
  private readonly geoDataParser: GeoDataParser;
  private readonly geoDataController: GeoDataController;
  private readonly terrainSystem: TerrainSystem;
  private readonly arSessionController: ARSessionController;
  private readonly vrSessionController: VRSessionController;
  private readonly voiceRecognitionManager: VoiceRecognitionManager;
  private readonly xrUIPanel: XRUIPanel | null = null;
  private xrLoadingPlane: Mesh | null = null;
  private xrLoadingMaterial: StandardMaterial | null = null;

  private hasBuiltOnce = false;

  private onSceneReadyCallback: (() => void) | null = null;
  private pendingTileLoad = 0;
  private pendingSceneAssets = 0;
  private skyboxReadyHandled = false;

  private applyWorldScale(): void {
    if (!this.contentRoot) return;

    if (this.xrMode === 'ar') {
      return;
    }

    const targetScale = this.xrMode === 'vr' ? XRManager.VR_WORLD_SCALE : 1;
    if (!Number.isFinite(targetScale) || targetScale <= 0) return;

    this.contentRoot.scaling.setAll(targetScale);

    const floorMesh = SceneBuilder.floor?.mesh;
    if (floorMesh && floorMesh.parent !== this.contentRoot) {
      floorMesh.scaling.setAll(targetScale);
    }
  }

  constructor(scene: Scene) {
    this.scene = scene;

    this.contentRoot = new TransformNode('xr-content-root', scene);
    this.contentRoot.rotationQuaternion = Quaternion.Identity();

    this.cameraManager = new CameraManager(scene);
    this.cameraManager.current.attach();

    SceneBuilder.buildBaseEnvironment(scene);
    this.ensureSceneFog();

    if (!SceneBuilder.isSkyboxTextureReady()) {
      this.pendingSceneAssets += 1;
      SceneBuilder.onSkyboxReady(() => {
        if (this.skyboxReadyHandled) return;
        this.skyboxReadyHandled = true;
        this.pendingSceneAssets = Math.max(0, this.pendingSceneAssets - 1);
        this.checkAndNotifySceneReady();
      });
    } else {
      this.skyboxReadyHandled = true;
    }

    this.interactionManager = new InteractionManager(scene);
    this.cullingManager = new CullingManager(XRManager.MAX_RENDER_DISTANCE);
    this.voiceRecognitionManager = new VoiceRecognitionManager();
    this.materialFactory = new FeatureMaterialFactory(scene, XRManager.MAX_TEXT_MATERIALS);
    this.terrainSystem = new TerrainSystem({
      scene: this.scene,
      contentRoot: this.contentRoot,
      obstacleMeshes: this.obstacleMeshes,
      getWorldOffset: () => this.worldOffset,
      getXRMode: () => this.xrMode,
      ensureSceneFog: this.ensureSceneFog.bind(this),
      onPendingTileLoadDelta: (delta) => {
        this.pendingTileLoad += delta;
      },
      onPendingTileLoadCheck: this.checkAndNotifySceneReady.bind(this),
      onFallbackToBasicFloor: () => this.setFloorMode('basic'),
      terrainHeightScale: XRManager.TERRAIN_HEIGHT_SCALE,
    });
    this.featureRenderer = new FeatureRenderer({
      scene: this.scene,
      contentRoot: this.contentRoot,
      materialFactory: this.materialFactory,
      cullingManager: this.cullingManager,
      obstacleMeshes: this.obstacleMeshes,
      toWorld: this.convertLonLatToWorld.bind(this),
      getWorldOffset: () => this.worldOffset,
      sampleTerrainScaled: this.terrainSystem.sampleTerrainScaled.bind(this.terrainSystem),
      textElevationBoost: XRManager.TEXT_ELEVATION_BOOST,
      textSizeScale: XRManager.TEXT_SIZE_SCALE,
    });
    this.arSessionController = new ARSessionController({
      scene: this.scene,
      contentRoot: this.contentRoot,
      interactionManager: this.interactionManager,
      cullingManager: this.cullingManager,
      getXRHelper: () => this.xrHelper,
      getXRMode: () => this.xrMode,
      pickInteractiveMeshFromScreenPoint: this.pickInteractiveMeshFromScreenPoint.bind(this),
      selectMesh: this.selectMesh.bind(this),
    });
    this.geoDataParser = new GeoDataParser({
      toWorld: this.convertLonLatToWorld.bind(this),
      getWorldOffset: () => this.worldOffset,
    });
    this.geoDataController = new GeoDataController({
      geoDataParser: this.geoDataParser,
      featureRenderer: this.featureRenderer,
      materialFactory: this.materialFactory,
      interactionManager: this.interactionManager,
      cameraManager: this.cameraManager,
      obstacleMeshes: this.obstacleMeshes,
      meshByFeatureKey: this.meshByFeatureKey,
      enableTerrain: XRManager.ENABLE_TERRAIN,
      getFloorMode: () => this.floorMode,
      getXRMode: () => this.xrMode,
      setFloorMode: this.setFloorMode.bind(this),
      buildTerrain: this.terrainSystem.buildTerrain.bind(this.terrainSystem),
      sampleTerrainScaled: this.terrainSystem.sampleTerrainScaled.bind(this.terrainSystem),
      checkAndNotifySceneReady: this.checkAndNotifySceneReady.bind(this),
      setGeoBounds: (bounds) => {
        this.geoBounds = bounds;
      },
      setOrigin: (lon0, lat0) => {
        this.originLon0 = lon0;
        this.originLat0 = lat0;
      },
      setWorldOffset: (offset) => {
        this.worldOffset = offset;
      },
      getWorldOffset: () => this.worldOffset,
      setBBox: (bbox) => {
        this.bbox = bbox;
      },
      setCentroid: (centroid) => {
        this.centroid = centroid;
      },
      getHeightmapResult: () => this.terrainSystem.getHeightmapResult(),
      setHeightmapResult: (result) => {
        this.terrainSystem.setHeightmapResult(result);
      },
      getTerrainMesh: () => this.terrainSystem.getTerrainMesh(),
      setTerrainMesh: (mesh) => {
        this.terrainSystem.setTerrainMesh(mesh);
      },
      getHasBuiltOnce: () => this.hasBuiltOnce,
      setHasBuiltOnce: (value) => {
        this.hasBuiltOnce = value;
      },
      convertLonLatToWorld: this.convertLonLatToWorld.bind(this),
    });
    this.xrUIPanel = new XRUIPanel(scene);
    this.vrSessionController = new VRSessionController({
      scene: this.scene,
      interactionManager: this.interactionManager,
      getXRHelper: () => this.xrHelper,
      getXRMode: () => this.xrMode,
      getUIPanel: () => this.xrUIPanel,
    });
    if (this.xrUIPanel) {
      this.xrUIPanel.onClose = () => {
        this.interactionManager.clearSelection();
      };
    }
  }

  public getScene(): Scene {
    return this.scene;
  }

  public pickInteractiveMeshFromScreenPoint(
    x: number,
    y: number,
    options?: { useViewport?: boolean },
  ): Mesh | null {
    return this.interactionManager.raycastFromScreenPoint(x, y, options);
  }

  public selectMesh(mesh: Mesh): void {
    this.interactionManager.selectAndHighlightMesh(mesh);

    if (this.interactionManager.onSelect) {
      this.interactionManager.onSelect(mesh);
    }
  }

  public selectMeshNoHighlight(mesh: Mesh): void {
    this.interactionManager.clearSelection();

    if (this.interactionManager.onSelect) {
      this.interactionManager.onSelect(mesh);
    }
  }

  public setVRMeshSelectionCallback(
    callback: (properties: GeoJSON.GeoJsonProperties | null) => void,
  ): void {
    this.interactionManager.onSelect = (mesh: Mesh) => {
      const metadata = mesh.metadata;
      const featureProperties = metadata?.featureProperties;
      callback(featureProperties ?? null);
    };
  }

  public setARDomOverlayElement(element: HTMLElement | null): void {
    this.arSessionController.setDomOverlayElement(element);
  }

  public setOnSceneReady(callback: (() => void) | null): void {
    this.onSceneReadyCallback = callback;
  }

  private checkAndNotifySceneReady(): void {
    if (this.pendingTileLoad === 0 && this.pendingSceneAssets === 0 && this.onSceneReadyCallback) {
      this.onSceneReadyCallback();
    }
  }

  public dispose(): void {
    this.arSessionController.teardownSession();
    this.disposeXRLoadingOverlay();

    this.obstacleMeshes.forEach((m) => {
      if (!m.isDisposed()) {
        m.dispose();
      }
    });
    this.obstacleMeshes.length = 0;

    this.meshByFeatureKey.clear();

    this.materialFactory.disposeBaseMaterials();

    this.terrainSystem.disposeAll();
    this.geoBounds = null;

    if (!this.contentRoot.isDisposed()) {
      this.contentRoot.dispose();
    }
  }

  public onXRReady(xr: WebXRDefaultExperience | null, sessionMode: XRSessionMode | null): void {
    this.xrHelper = xr;
    let xrMode: XRMode = 'none';
    if (sessionMode === 'immersive-ar') {
      xrMode = 'ar';
    } else if (sessionMode === 'immersive-vr') {
      xrMode = 'vr';
    }
    this.xrMode = xrMode;

    this.vrSessionController.onXRReady();

    if (this.xrHelper && this.xrMode === 'ar') {
      this.arSessionController.setupSession();
    } else {
      this.arSessionController.teardownSession();
    }

    this.applyRenderMode();

    const terrainMesh = this.terrainSystem.getTerrainMesh();
    if (
      this.terrainSystem.getHeightmapResult() &&
      terrainMesh &&
      this.xrHelper?.teleportation &&
      this.xrMode === 'vr'
    ) {
      try {
        this.xrHelper.teleportation.addFloorMesh(terrainMesh);
      } catch {
        // ignore
      }
      const floor = SceneBuilder.floor;
      if (floor?.mesh) {
        try {
          floor.mesh.isVisible = false;
          floor.mesh.setEnabled(false);
        } catch {
          // ignore
        }
      }
    }

    this.setFloorMode(this.floorMode);
  }

  public updateCulling(): void {
    const xrCamera = this.xrHelper?.baseExperience?.camera ?? null;
    const camera = xrCamera ?? this.cameraManager.current.camera;
    if (!camera) return;
    this.cullingManager.update(camera);
  }

  public updateCamera(delta: number): void {
    if (this.xrHelper?.baseExperience?.sessionManager?.session) {
      return;
    }
    this.cameraManager.current.update(delta);

    this.clampCameraToSceneLimits(0.5);
  }

  private convertWorldToLonLat(
    x: number,
    z: number,
    lon0: number,
    lat0: number,
  ): { lon: number; lat: number } {
    const radius = 6378137;
    const radFactor = Math.PI / 180;

    if (this.floorMode === 'tiles') {
      const lon = lon0 + x / radius / radFactor;
      const y0 = Math.log(Math.tan(Math.PI / 4 + (lat0 * radFactor) / 2));
      const y1 = y0 + z / radius;
      const lat = (2 * Math.atan(Math.exp(y1)) - Math.PI / 2) / radFactor;
      return { lon, lat };
    }

    const cosLat0 = Math.cos(lat0 * radFactor);
    const lon = lon0 + x / (radius * cosLat0) / radFactor;
    const lat = lat0 + z / radius / radFactor;
    return { lon, lat };
  }

  public clampCameraToSceneLimits(marginY: number = 0.5): void {
    if (this.xrMode === 'ar') return;

    const cam = this.cameraManager.current.camera;
    if (!cam) return;

    let minY: number | null = null;
    const heightmapResult = this.terrainSystem.getHeightmapResult();
    if (heightmapResult && this.originLon0 !== null && this.originLat0 !== null) {
      const offX = this.worldOffset?.x ?? 0;
      const offZ = this.worldOffset?.z ?? 0;
      const localX = cam.position.x - offX;
      const localZ = cam.position.z - offZ;
      const { lon, lat } = this.convertWorldToLonLat(
        localX,
        localZ,
        this.originLon0,
        this.originLat0,
      );
      const terrainY = this.terrainSystem.sampleTerrainScaled(lon, lat);
      const baseOffsetY = this.terrainSystem.getTerrainMesh()?.position.y ?? 0;
      minY = terrainY + baseOffsetY + marginY;
    } else {
      const floorY = SceneBuilder.floor?.mesh?.position?.y ?? 0;
      minY = floorY + marginY;
    }

    if (minY !== null && cam.position.y < minY) {
      cam.position.y = minY;
    }

    let bounds: BBox | null = null;
    if (this.bbox) {
      bounds = this.bbox;
    } else if (this.geoBounds && this.originLon0 !== null && this.originLat0 !== null) {
      bounds = computeWorldXZBoundsFromGeoBounds(
        this.geoBounds,
        this.originLon0,
        this.originLat0,
        this.worldOffset,
        this.floorMode,
      );
    }

    if (bounds) {
      cam.position.x = Math.min(Math.max(cam.position.x, bounds.minX), bounds.maxX);
      cam.position.z = Math.min(Math.max(cam.position.z, bounds.minZ), bounds.maxZ);
    }
  }

  public rotateYaw(deltaRadians: number): void {
    if (this.xrMode !== 'vr') return;

    const xrCam = this.xrHelper?.baseExperience?.camera;
    if (xrCam && hasRotationQuaternion(xrCam) && xrCam.rotationQuaternion) {
      const yaw = Quaternion.FromEulerAngles(0, deltaRadians, 0);
      xrCam.rotationQuaternion = yaw.multiply(xrCam.rotationQuaternion);
      return;
    }

    const cam = this.cameraManager.current.camera;
    if (cam?.rotation) {
      cam.rotation.y += deltaRadians;
    }
  }

  public startVoiceRecognition(): void {
    if (!this.voiceRecognitionManager.isSupported()) {
      return;
    }
    this.voiceRecognitionManager.start();
  }

  public stopVoiceRecognition(): void {
    this.voiceRecognitionManager.stop();
  }

  public isVoiceRecognitionSupported(): boolean {
    return this.voiceRecognitionManager.isSupported();
  }

  public isVoiceListening(): boolean {
    return this.voiceRecognitionManager.getIsListening();
  }

  public setVoiceCommandCallback(
    callback: (command: string, confidence: number, transcript: string) => void,
  ): void {
    this.voiceRecognitionManager.onCommandDetected = callback;
  }

  public getUIPanel(): XRUIPanel | null {
    return this.xrUIPanel;
  }

  public setXRLoadingVisible(visible: boolean): void {
    if (!visible) {
      if (this.xrLoadingPlane) {
        this.xrLoadingPlane.setEnabled(false);
      }
      return;
    }

    if (!this.xrHelper?.baseExperience?.sessionManager?.session) {
      return;
    }

    const xrCam =
      this.xrHelper?.input?.xrCamera ??
      this.xrHelper?.baseExperience?.camera ??
      this.scene.activeCamera;
    if (!xrCam) return;

    this.ensureXRLoadingOverlay();

    if (this.xrLoadingPlane) {
      this.xrLoadingPlane.parent = xrCam;
      this.xrLoadingPlane.position.set(0, 0, 1.2);
      this.xrLoadingPlane.setEnabled(true);
    }
  }

  public handleXRSessionEnded(): void {
    if (this.xrMode === 'ar') {
      this.arSessionController.teardownSession();
    }

    if (this.xrMode === 'vr') {
      this.stopVoiceRecognition();
    }

    const cam = this.cameraManager.current.camera;
    if (cam) {
      this.scene.activeCamera = cam;
      this.cameraManager.current.attach();
    }
  }

  public updateUIPanel(): void {
    this.vrSessionController.updateUIPanel();
  }

  public teleportToLastTarget(): boolean {
    return this.vrSessionController.teleportToLastTarget();
  }

  public toggleInfoOverlay(): boolean {
    return this.vrSessionController.toggleInfoOverlay();
  }

  public isInfoOverlayActive(): boolean {
    return this.vrSessionController.isInfoOverlayActive();
  }

  private convertLonLatToWorld(lon: number, lat: number, lon0: number, lat0: number): Vector3 {
    if (this.floorMode === 'tiles') {
      return convertLonLatToWorldWebMercator(lon, lat, lon0, lat0);
    }

    return convertLonLatToWorldBasic(lon, lat, lon0, lat0);
  }

  public getCentroid(): Vector3 | null {
    return this.centroid;
  }

  public async loadGeoJSON(data: unknown): Promise<void> {
    return this.geoDataController.loadGeoJSON(data);
  }

  public async updateGeoData(data: unknown): Promise<void> {
    return this.geoDataController.updateGeoData(data);
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraManager.switch(mode);
  }

  public setFloorMode(mode: FloorMode): void {
    this.floorMode = mode;
    const floor = SceneBuilder.floor;
    if (!floor) return;

    const terrainMesh = this.terrainSystem.getTerrainMesh();
    if (this.handleTilesWithTerrain(mode, terrainMesh)) return;
    if (this.handleHasTerrain()) return;

    this.createFloor(mode, floor);
    this.handleTilesFloorOverlays(mode, floor);
    this.handleTeleportationFloorMesh(floor);
    this.handleARFloorMesh(floor);
  }

  private handleTilesWithTerrain(mode: FloorMode, terrainMesh: Mesh | null): boolean {
    if (mode === 'tiles' && terrainMesh) {
      this.terrainSystem.disposeTerrain();
      return true;
    }
    return false;
  }

  private handleHasTerrain(): boolean {
    if (!this.terrainSystem.hasTerrain()) return false;
    const floorMesh = SceneBuilder.floor?.mesh;
    if (floorMesh) {
      try {
        floorMesh.isVisible = false;
        floorMesh.setEnabled(false);
      } catch {
        // ignore
      }
    }
    if (this.xrHelper?.teleportation && this.xrMode === 'vr') {
      try {
        const activeTerrainMesh = this.terrainSystem.getTerrainMesh();
        if (activeTerrainMesh) {
          this.xrHelper.teleportation.addFloorMesh(activeTerrainMesh);
        }
      } catch {
        // ignore
      }
    }
    return true;
  }

  private createFloor(mode: FloorMode, floor: GISFloor): void {
    if (mode === 'basic') {
      floor.createBasicFloor();
    } else if (mode === 'bbox' && this.bbox) {
      const { minX, maxX, minZ, maxZ } = this.bbox;
      floor.createBBoxFloor(minX, maxX, minZ, maxZ);
    } else if (mode === 'tiles') {
      const geoFloorBounds =
        this.geoBounds && this.originLon0 !== null && this.originLat0 !== null
          ? computeWorldXZBoundsFromGeoBounds(
              this.geoBounds,
              this.originLon0,
              this.originLat0,
              this.worldOffset,
              mode,
            )
          : null;

      if (geoFloorBounds) {
        floor.createBBoxFloor(
          geoFloorBounds.minX,
          geoFloorBounds.maxX,
          geoFloorBounds.minZ,
          geoFloorBounds.maxZ,
        );
      } else if (this.bbox) {
        const { minX, maxX, minZ, maxZ } = this.bbox;
        floor.createBBoxFloor(minX, maxX, minZ, maxZ);
      } else {
        floor.createTilesFloor();
      }
    }
  }

  private handleTilesFloorOverlays(mode: FloorMode, floor: GISFloor): void {
    if (
      mode !== 'tiles' ||
      !this.geoBounds ||
      !(this.bbox || (this.originLon0 !== null && this.originLat0 !== null))
    ) {
      return;
    }
    const worldBounds =
      this.originLon0 !== null && this.originLat0 !== null
        ? computeWorldXZBoundsFromGeoBounds(
            this.geoBounds,
            this.originLon0,
            this.originLat0,
            this.worldOffset,
            mode,
          )
        : null;

    const sourceBounds = worldBounds ?? this.bbox;
    if (!sourceBounds) return;
    const { minX, maxX, minZ, maxZ } = sourceBounds;
    const widthMeters = Math.abs(maxX - minX);
    const heightMeters = Math.abs(maxZ - minZ);
    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;

    this.terrainSystem.createFloorOverlays({
      bounds: this.geoBounds,
      worldCenterXZ: { x: centerX, z: centerZ },
      worldSizeMeters: { width: widthMeters, height: heightMeters },
    });

    const floorMesh = floor.mesh;
    if (floorMesh) {
      try {
        floorMesh.setEnabled(true);
        floorMesh.isPickable = false;
        floorMesh.isVisible = true;
        floorMesh.visibility = this.xrMode === 'ar' ? 1 : 0;
      } catch {
        // ignore
      }
    }
  }

  private handleTeleportationFloorMesh(floor: GISFloor): void {
    if (this.xrMode !== 'ar' && this.xrHelper?.teleportation && floor.mesh) {
      floor.mesh.isPickable = false;
      this.xrHelper.teleportation.addFloorMesh(floor.mesh);
    }
  }

  private handleARFloorMesh(floor: GISFloor): void {
    if (this.xrMode === 'ar' && floor.mesh) {
      try {
        floor.mesh.parent = this.contentRoot;
        floor.mesh.setEnabled(true);
        floor.mesh.isVisible = true;
      } catch {
        // ignore
      }
    }
  }

  private applyRenderMode(): void {
    const mode: 'vr' | 'ar' = this.xrMode === 'ar' ? 'ar' : 'vr';
    SceneBuilder.applyRenderMode(this.scene, mode);

    if (this.xrUIPanel) {
      this.xrUIPanel.setEnabled(mode === 'vr');
    }

    this.applyWorldScale();
  }

  public clearSelection(): void {
    this.interactionManager.clearSelection();
  }

  private ensureSceneFog(): void {
    if (this.scene.fogEnabled) return;
    this.scene.fogEnabled = true;
    this.scene.fogMode = 1;
    this.scene.fogColor = new Color3(0.5, 0.6, 0.7);
    this.scene.fogDensity = 0.0008;
  }

  private ensureXRLoadingOverlay(): void {
    if (this.xrLoadingPlane && this.xrLoadingMaterial) return;

    const plane = MeshBuilder.CreatePlane('xr-loading-overlay', { size: 2.6 }, this.scene);
    plane.isPickable = false;
    plane.renderingGroupId = 3;

    const mat = new StandardMaterial('xr-loading-mat', this.scene);
    mat.disableLighting = true;
    mat.emissiveColor = new Color3(0, 0, 0);
    mat.diffuseColor = new Color3(0, 0, 0);
    mat.alpha = 0.85;

    plane.material = mat;
    plane.setEnabled(false);

    this.xrLoadingPlane = plane;
    this.xrLoadingMaterial = mat;
  }

  private disposeXRLoadingOverlay(): void {
    if (this.xrLoadingPlane && !this.xrLoadingPlane.isDisposed()) {
      this.xrLoadingPlane.dispose();
    }
    if (this.xrLoadingMaterial) {
      this.xrLoadingMaterial.dispose();
    }
    this.xrLoadingPlane = null;
    this.xrLoadingMaterial = null;
  }
}
