/* eslint-disable */

import {
  Scene,
  Vector3,
  Color3,
  Mesh,
  MeshBuilder,
  DynamicTexture,
  VertexData,
  VertexBuffer,
  StandardMaterial,
  HemisphericLight,
  Quaternion,
  TransformNode,
  Observer,
} from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import { WebXRFeatureName } from '@babylonjs/core/XR/webXRFeaturesManager';
import SceneBuilder from './SceneBuilder';
import CameraManager from './cameras/CameraManager';
import type { CameraMode } from './cameras/CameraManager';
import InteractionManager from './interaction/InteractionManager';
import { getTerrainHeightmap, type HeightmapResult } from './terrain/TerrainHeightmapProvider';
import { SemanticClassifier } from './terrain/SemanticClassifier';
import { SimpleWaterLayer } from './terrain/SimpleWaterLayer';
import { createTerrainMapOverlay } from './terrain/GroundWithMapTiles';
import CullingManager from './performance/CullingManager';
import VoiceRecognitionManager from './interaction/VoiceRecognitionManager';
import XRUIPanel from './ui/XRUIPanel';

type GeoJSONPosition = [number, number];
type GeoJSONPoint = GeoJSONPosition;
type GeoJSONMultiPoint = GeoJSONPosition[];
type GeoJSONPolygon = GeoJSONPosition[][];
type GeoJSONMultiPolygon = GeoJSONPolygon[];

type BBox = { minX: number; maxX: number; minZ: number; maxZ: number };

interface FeatureGeometry {
  type?: 'Polygon' | 'MultiPolygon' | 'Point' | 'MultiPoint';
  coordinates?: GeoJSONPolygon | GeoJSONMultiPolygon | GeoJSONPoint | GeoJSONMultiPoint;
}

interface FeatureProperties {
  initial_uv?: string;
  name?: string;
  vr_radius?: number;
  vr_color?: string;
  vr_text?: string;
  vr_text_size?: number;
}

interface GeoJSONFeature {
  geometry?: FeatureGeometry;
  properties?: FeatureProperties;
}

interface GeoJSONFile {
  features?: GeoJSONFeature[];
  data?: { features?: GeoJSONFeature[] };
}

type ExtrudeResult = { mesh: Mesh; center: Vector3; bbox: BBox } | null;

type LonLatBounds = { minLon: number; minLat: number; maxLon: number; maxLat: number };
type XRSessionMode = 'immersive-vr' | 'immersive-ar';
type XRMode = 'vr' | 'ar' | 'none';

export default class XRManager {
  private readonly scene: Scene;
  private readonly cameraManager: CameraManager;
  private readonly interactionManager: InteractionManager;

  private static readonly ENABLE_TERRAIN = true;
  private static readonly TERRAIN_HEIGHT_SCALE = 1;
  private static readonly MAX_RENDER_DISTANCE = 10000000;
  private static readonly TEXT_ELEVATION_BOOST = 1000;
  private static readonly TEXT_SIZE_SCALE = 750;
  private static readonly MAX_TEXT_MATERIALS = 200;
  private static readonly VR_WORLD_SCALE = 0.15;

  private floorMode: 'basic' | 'bbox' | 'tiles' = 'tiles';
  private bbox: BBox | null = null;
  private geoBounds: LonLatBounds | null = null;

  private readonly obstacleMeshes: Mesh[] = [];
  private heightmapResult: HeightmapResult | null = null;
  private waterLayer: SimpleWaterLayer | null = null;
  private terrainMapOverlay: Mesh | null = null;
  private terrainMapOverlayDetail: Mesh | null = null;
  private terrainMapOverlayRequestId = 0;
  private terrainMapOverlayDetailObserver: Observer<Scene> | null = null;
  private terrainMapOverlayDetailCenter: Vector3 | null = null;
  private terrainMapOverlayDetailSize: { width: number; height: number } | null = null;

  private xrHelper: WebXRDefaultExperience | null = null;
  private xrMode: XRMode = 'none';

  private centroid: Vector3 | null = null;
  private worldOffset: Vector3 | null = null;
  private originLon0: number | null = null;
  private originLat0: number | null = null;
  private terrainMesh: Mesh | null = null;
  private contentRoot: TransformNode;

  private readonly materialCache: Map<string, StandardMaterial> = new Map();
  private readonly meshByFeatureKey: Map<string, Mesh> = new Map();
  private readonly textMaterialCache: Map<string, StandardMaterial> = new Map();
  private cullingManager: CullingManager;
  private voiceRecognitionManager: VoiceRecognitionManager;
  private xrUIPanel: XRUIPanel | null = null;
  private lastTeleportTarget: Vector3 | null = null;
  private infoOverlayActive = false;
  private activeBadgeHand: 'left' | 'right' = 'right';
  private arDomOverlayElement: HTMLElement | null = null;
  private xrLoadingPlane: Mesh | null = null;
  private xrLoadingMaterial: StandardMaterial | null = null;

  private hasBuiltOnce = false;
  private terrainOffsetRaw: number | null = null;

  private onSceneReadyCallback: (() => void) | null = null;
  private pendingTileLoad = 0;
  private pendingSceneAssets = 0;
  private skyboxReadyHandled = false;

  private arPlacementDone = false;

  private arContentOffset: Vector3 = Vector3.Zero();
  private arCurrentScale: number | null = null;
  private arInitialScale = 0.15;
  private arPlacementYOffset = -0.8;

  private arPanLimitX = 10;
  private arPanLimitZ = 10;

  private arMinScale = 0.001;
  private arMaxScale = 1;

  private arTapThreshold = 10;

  private arControlOverlayEl: HTMLDivElement | null = null;
  private arControlCanvas: HTMLCanvasElement | null = null;
  private arControlCtx: CanvasRenderingContext2D | null = null;
  private arControlSlider: HTMLDivElement | null = null;
  private arPanPointerId: number | null = null;
  private arPanVector: { x: number; y: number } | null = null;
  private arPanRafId: number | null = null;
  private arPanLastTs: number | null = null;
  private arSliderPointerId: number | null = null;
  private arSliderValue = 0.5;
  private arSliderIndicatorTimer: number | null = null;
  private arOrientationHintEl: HTMLDivElement | null = null;
  private arOrientationHandler: (() => void) | null = null;
  private arInteractionsBlocked = false;
  private arPanMaxRadius = 30;
  private arSliderBaseY: number | null = null;
  private arSliderYOffsetMin = -15;
  private arSliderYOffsetMax = 0;
  private arPhysicalMovementMultiplier = 50;
  private arPhysicalMovementMinMeters = 0.01;
  private arPhysicalMovementObserver: Observer<Scene> | null = null;
  private arLastXRCameraPos: Vector3 | null = null;

  private getARCurrentScale(): number {
    if (this.arCurrentScale === null || !Number.isFinite(this.arCurrentScale)) {
      return this.arInitialScale;
    }
    return this.arCurrentScale;
  }

  private getARScaleRatio(): number {
    const base = Number.isFinite(this.arInitialScale) && this.arInitialScale > 0
      ? this.arInitialScale
      : 1;
    const current = this.getARCurrentScale();
    const ratio = current / base;
    return Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
  }

  private getARPanSpeed(): number {
    const baseSpeed = 0.15;
    const speed = baseSpeed * this.getARScaleRatio();
    return Math.min(0.6, Math.max(0.04, speed));
  }

  private getARPhysicalMovementMultiplier(): number {
    const base = Math.max(1, this.arPhysicalMovementMultiplier);
    const current = this.getARCurrentScale();
    const ratio =
      Number.isFinite(this.arInitialScale) && this.arInitialScale > 0
        ? this.arInitialScale / Math.max(1e-3, current)
        : 1;
    const multiplier = base * ratio;
    return Math.min(200, Math.max(1, multiplier));
  }

  private clampARContentOffset(): void {
    if (!this.contentRoot) return;
    if (!this.arContentOffset) return;

    const basePosition = this.contentRoot.position.subtract(this.arContentOffset);
    const nextOffset = this.arContentOffset.clone();
    nextOffset.x = Math.max(-this.arPanLimitX, Math.min(this.arPanLimitX, nextOffset.x));
    nextOffset.z = Math.max(-this.arPanLimitZ, Math.min(this.arPanLimitZ, nextOffset.z));

    this.arContentOffset.copyFrom(nextOffset);
    this.contentRoot.position.copyFrom(basePosition.add(this.arContentOffset));
  }

  private disposeTerrainMapOverlays(): void {
    if (this.terrainMapOverlay && !this.terrainMapOverlay.isDisposed()) {
      try {
        this.terrainMapOverlay.dispose();
      } catch (_) {}
    }
    if (this.terrainMapOverlayDetail && !this.terrainMapOverlayDetail.isDisposed()) {
      try {
        this.terrainMapOverlayDetail.dispose();
      } catch (_) {}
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
    const cam = this.xrHelper?.baseExperience?.camera ?? this.scene.activeCamera;
    if (!cam) return;

    const pos = (cam as any).globalPosition ?? cam.position;
    const dx = pos.x - this.terrainMapOverlayDetailCenter.x;
    const dz = pos.z - this.terrainMapOverlayDetailCenter.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    const scale = this.contentRoot?.scaling?.x ?? 1;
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

  private applyWorldScale(): void {
    if (!this.contentRoot) return;

    if (this.xrMode === 'ar') {
      return;
    }

    const targetScale = this.xrMode === 'vr' ? XRManager.VR_WORLD_SCALE : 1;
    if (!Number.isFinite(targetScale) || targetScale <= 0) return;

    this.contentRoot.scaling.setAll(targetScale);

    const floorMesh = (SceneBuilder as any)?.floor?.mesh as Mesh | undefined;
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
    this.xrUIPanel = new XRUIPanel(scene);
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
      const metadata = mesh.metadata as any;
      const featureProperties = metadata?.featureProperties;
      callback(featureProperties ?? null);
    };
  }

  public setARDomOverlayElement(element: HTMLElement | null): void {
    this.arDomOverlayElement = element;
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
    this.teardownARSession();
    this.disposeXRLoadingOverlay();

    this.obstacleMeshes.forEach((m) => {
      if (!m.isDisposed()) {
        m.dispose();
      }
    });
    this.obstacleMeshes.length = 0;

    this.meshByFeatureKey.clear();

    this.materialCache.forEach((mat) => {
      mat.dispose();
    });
    this.materialCache.clear();

    this.disposeTerrainMapOverlays();
    this.terrainMapOverlayRequestId += 1;

    if (this.terrainMesh && !this.terrainMesh.isDisposed()) {
      this.terrainMesh.dispose();
    }
    this.terrainMesh = null;
    this.heightmapResult = null;
    this.geoBounds = null;

    if (!this.contentRoot.isDisposed()) {
      this.contentRoot.dispose();
    }
  }

  public onXRReady(xr: WebXRDefaultExperience | null, sessionMode: XRSessionMode | null): void {
    this.xrHelper = xr;
    this.xrMode =
      sessionMode === 'immersive-ar' ? 'ar' : sessionMode === 'immersive-vr' ? 'vr' : 'none';

    if (this.xrHelper && this.xrMode === 'vr') {
      this.interactionManager.attachXR(this.xrHelper);

      if (this.xrHelper.teleportation) {
        this.xrHelper.teleportation.onTargetMeshPositionUpdatedObservable.add((pickInfo) => {
          if (pickInfo?.pickedPoint) {
            this.lastTeleportTarget = pickInfo.pickedPoint.clone();
          }
        });
      }
    }

    if (this.xrHelper && this.xrMode === 'ar') {
      this.setupARSession();
    } else {
      this.teardownARSession();
    }

    this.applyRenderMode();

    if (
      this.heightmapResult &&
      this.terrainMesh &&
      this.xrHelper?.teleportation &&
      this.xrMode === 'vr'
    ) {
      try {
        this.xrHelper.teleportation.addFloorMesh(this.terrainMesh);
      } catch (_) {}
      if ((SceneBuilder as any).floor?.mesh) {
        try {
          (SceneBuilder as any).floor.mesh.isVisible = false;
          (SceneBuilder as any).floor.mesh.setEnabled(false);
        } catch (_) {}
      }
    }

    this.setFloorMode(this.floorMode);
  }

  public updateCulling(): void {
    this.cullingManager.update(this.cameraManager.current.camera);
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
    if (this.heightmapResult && this.originLon0 !== null && this.originLat0 !== null) {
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
      const terrainY = this.sampleTerrainScaled(lon, lat);
      const baseOffsetY = this.terrainMesh?.position.y ?? 0;
      minY = terrainY + baseOffsetY + marginY;
    } else {
      const floorY = (SceneBuilder as any)?.floor?.mesh?.position?.y ?? 0;
      minY = floorY + marginY;
    }

    if (minY !== null && cam.position.y < minY) {
      cam.position.y = minY;
    }

    let bounds: BBox | null = null;
    if (this.bbox) {
      bounds = this.bbox;
    } else if (this.geoBounds && this.originLon0 !== null && this.originLat0 !== null) {
      bounds = XRManager.computeWorldXZBoundsFromGeoBounds(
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

    const xrCam = this.xrHelper?.baseExperience?.camera as any;
    if (xrCam?.rotationQuaternion) {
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
      this.xrLoadingPlane.parent = xrCam as any;
      this.xrLoadingPlane.position.set(0, 0, 1.2);
      this.xrLoadingPlane.setEnabled(true);
    }
  }

  public handleXRSessionEnded(): void {
    // eslint-disable-next-line no-console

    if (this.xrMode === 'ar') {
      // eslint-disable-next-line no-console
      this.teardownARSession();
    }

    if (this.xrMode === 'vr') {
      // eslint-disable-next-line no-console
      this.stopVoiceRecognition();
    }

    const cam = this.cameraManager.current.camera as any;
    if (cam) {
      this.scene.activeCamera = cam;
      this.cameraManager.current.attach();
      // eslint-disable-next-line no-console
    } else {
      // eslint-disable-next-line no-console
    }

    // eslint-disable-next-line no-console
  }

  public setVoiceStatus(): void {}

  public updateUIPanel(): void {
    if (this.xrMode !== 'vr') return;
    if (!this.xrUIPanel) return;

    const xrCam = this.xrHelper?.baseExperience?.camera as any;
    const cam = xrCam ?? this.scene.activeCamera;
    if (!cam?.position || !cam.getDirection) return;

    const forward = cam.getDirection(Vector3.Forward());

    this.xrUIPanel.updateFromCamera(cam.position, forward);

    const wristPos = this.getWristPosition();
    if (wristPos) {
      this.xrUIPanel.setBadgeAnchorPosition(wristPos);
    }
  }

  public toggleBadgeHand(): 'left' | 'right' {
    this.activeBadgeHand = this.activeBadgeHand === 'right' ? 'left' : 'right';
    return this.activeBadgeHand;
  }

  private getWristPosition(): Vector3 | null {
    if (!this.xrHelper?.input?.controllers) {
      return null;
    }

    const controllers = this.xrHelper.input.controllers;
    if (controllers.length === 0) {
      return null;
    }

    for (let i = 0; i < controllers.length; i += 1) {
      const controller = controllers[i];
      if (!controller) continue;

      const controllerHand = (controller as any).inputSource?.hand;
      const isMatchingHand =
        this.activeBadgeHand === 'right' ? controllerHand === 'right' : controllerHand === 'left';

      const hasNoHandInfo = !controllerHand;
      const isMatchingByIndex =
        (this.activeBadgeHand === 'left' && i === 0) ||
        (this.activeBadgeHand === 'right' && i === controllers.length - 1);

      if (!isMatchingHand && !hasNoHandInfo && !isMatchingByIndex) {
        continue;
      }

      const grip = (controller as any).grip;
      if (grip?.position) {
        const offset = new Vector3(0, -0.06, -0.06);
        const gripPos = grip.position.clone().add(offset);
        return gripPos;
      }

      const pointer = (controller as any).pointer;
      if (pointer?.position) {
        const offset = new Vector3(0, -0.06, -0.06);
        const pointerPos = pointer.position.clone().add(offset);
        return pointerPos;
      }
    }

    return null;
  }

  public teleportToLastTarget(): boolean {
    if (this.xrMode !== 'vr') return false;
    if (!this.xrHelper?.baseExperience?.camera) return false;
    if (!this.lastTeleportTarget) return false;

    const xrCam = this.xrHelper.baseExperience.camera as any;
    const currentPos = xrCam.position as Vector3;
    xrCam.position = new Vector3(
      this.lastTeleportTarget.x,
      currentPos.y,
      this.lastTeleportTarget.z,
    );

    return true;
  }

  public toggleInfoOverlay(): boolean {
    this.infoOverlayActive = !this.infoOverlayActive;
    return this.infoOverlayActive;
  }

  public isInfoOverlayActive(): boolean {
    return this.infoOverlayActive;
  }

  private static convert(lon: number, lat: number, lon0: number, lat0: number): Vector3 {
    const radius = 6378137;
    const radFactor = Math.PI / 180;
    const cosLat0 = Math.cos(lat0 * radFactor);

    const x = (lon - lon0) * radFactor * radius * cosLat0;
    const z = (lat - lat0) * radFactor * radius;

    return new Vector3(x, 0, z);
  }

  private static convertWebMercator(lon: number, lat: number, lon0: number, lat0: number): Vector3 {
    const radius = 6378137;
    const radFactor = Math.PI / 180;

    const x = (lon - lon0) * radFactor * radius;

    const y0 = Math.log(Math.tan(Math.PI / 4 + (lat0 * radFactor) / 2));
    const y1 = Math.log(Math.tan(Math.PI / 4 + (lat * radFactor) / 2));
    const z = (y1 - y0) * radius;

    return new Vector3(x, 0, z);
  }

  private convertLonLatToWorld(lon: number, lat: number, lon0: number, lat0: number): Vector3 {
    if (this.floorMode === 'tiles') {
      return XRManager.convertWebMercator(lon, lat, lon0, lat0);
    }

    return XRManager.convert(lon, lat, lon0, lat0);
  }

  public getCentroid(): Vector3 | null {
    return this.centroid;
  }

  private async buildTerrain(
    geojson: GeoJSON.FeatureCollection,
    lon0: number,
    lat0: number,
  ): Promise<void> {
    try {
      if (!geojson.features || geojson.features.length === 0) {
        return;
      }

      this.heightmapResult = await getTerrainHeightmap(geojson);

      const { heightData, width, height, metersPerPixel, bounds } = this.heightmapResult as any;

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
        geojson.features as any,
        lon0,
        lat0,
        this.worldOffset,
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
          const y = centered * XRManager.TERRAIN_HEIGHT_SCALE;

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
      const centerWorld = XRManager.convert(centerLon, centerLat, lon0, lat0);
      if (this.worldOffset) centerWorld.addInPlace(this.worldOffset);
      terrainMesh.position = new Vector3(centerWorld.x, -0.1, centerWorld.z);
      terrainMesh.parent = this.contentRoot;
      terrainMesh.checkCollisions = true;
      terrainMesh.receiveShadows = true;
      terrainMesh.isPickable = false;

      const terrainMat = new StandardMaterial('terrainMat', this.scene);

      terrainMat.diffuseColor = Color3.White();
      terrainMat.specularColor = new Color3(0, 0, 0);
      (terrainMat as any).useVertexColors = true;
      terrainMat.alpha = 1.0;
      terrainMat.backFaceCulling = false;
      terrainMesh.material = terrainMat;

      if (this.scene.lights.length === 0) {
        const hemi = new HemisphericLight('terrainHemiLight', new Vector3(0, 1, 0), this.scene);
        hemi.intensity = 0.9;
      }

      if (hasWater && waterYMin !== Infinity) {
        const waterY = (waterYMin + waterYMax) / 2;
        if (!this.waterLayer) {
          this.waterLayer = new SimpleWaterLayer();
        }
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

      if (this.xrMode !== 'ar') {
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
            width: totalWidthMeters * detailScale,
            height: totalHeightMeters * detailScale,
          };

          this.pendingTileLoad += 2;

          createTerrainMapOverlay({
            scene: this.scene,
            style: '/data/map_style.json',
            bounds: {
              minLon: bounds.minLon,
              minLat: bounds.minLat,
              maxLon: bounds.maxLon,
              maxLat: bounds.maxLat,
            },
            worldCenterXZ: { x: centerWorld.x, z: centerWorld.z },
            worldSizeMeters: { width: totalWidthMeters, height: totalHeightMeters },
            y: -0.095,
            maxTextureSizePx: 3072,
            tileSizePx: 256,
            maxTilesPerAxis: 12,
            anisotropyLevel: 8,
            zOffset: -2,
            debugLabel: 'xr-terrain-map-overlay',
          })
            .then((overlay) => {
              if (!overlay) {
                this.pendingTileLoad -= 1;
                this.checkAndNotifySceneReady();
                return;
              }
              if (overlayRequestId !== this.terrainMapOverlayRequestId) {
                try {
                  overlay.dispose();
                } catch (_) {}
                this.pendingTileLoad -= 1;
                this.checkAndNotifySceneReady();
                return;
              }

              overlay.parent = this.contentRoot;
              this.terrainMapOverlay = overlay;
              this.obstacleMeshes.push(overlay);

              this.pendingTileLoad -= 1;
              this.checkAndNotifySceneReady();
            })
            .catch(() => {
              this.pendingTileLoad -= 1;
              this.checkAndNotifySceneReady();
            });

          createTerrainMapOverlay({
            scene: this.scene,
            style: '/data/map_style.json',
            bounds: detailBounds,
            worldCenterXZ: { x: centerWorld.x, z: centerWorld.z },
            worldSizeMeters: detailWorldSize,
            y: -0.094,
            maxTextureSizePx: 4096,
            tileSizePx: 256,
            maxTilesPerAxis: 8,
            anisotropyLevel: 16,
            zOffset: -3,
            debugLabel: 'xr-terrain-map-overlay-detail',
          })
            .then((overlay) => {
              if (!overlay) {
                this.pendingTileLoad -= 1;
                this.checkAndNotifySceneReady();
                return;
              }
              if (overlayRequestId !== this.terrainMapOverlayRequestId) {
                try {
                  overlay.dispose();
                } catch (_) {}
                this.pendingTileLoad -= 1;
                this.checkAndNotifySceneReady();
                return;
              }

              overlay.parent = this.contentRoot;
              this.terrainMapOverlayDetail = overlay;
              this.terrainMapOverlayDetailCenter = new Vector3(centerWorld.x, -0.094, centerWorld.z);
              this.terrainMapOverlayDetailSize = {
                width: detailWorldSize.width,
                height: detailWorldSize.height,
              };
              this.obstacleMeshes.push(overlay);
              this.attachTerrainMapOverlayDetailObserver();
              this.updateTerrainMapOverlayDetailVisibility();

              this.pendingTileLoad -= 1;
              this.checkAndNotifySceneReady();
            })
            .catch(() => {
              this.pendingTileLoad -= 1;
              this.checkAndNotifySceneReady();
            });
        } catch (_) {}
      }

      if (this.xrHelper?.teleportation && this.xrMode === 'vr') {
        try {
          this.xrHelper.teleportation.addFloorMesh(terrainMesh);
        } catch (_) {}
      }
    } catch (error) {
      this.setFloorMode('basic');
    }
  }

  private sampleTerrainRaw(lon: number, lat: number): number | null {
    if (!this.heightmapResult) return null;
    const { bounds, width, height, heightData } = this.heightmapResult as any;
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

  private sampleTerrainScaled(lon: number, lat: number): number {
    const raw = this.sampleTerrainRaw(lon, lat);
    if (raw === null || this.terrainOffsetRaw === null) return 0;
    return (raw - this.terrainOffsetRaw) * XRManager.TERRAIN_HEIGHT_SCALE;
  }

  public async loadGeoJSON(data: unknown): Promise<void> {
    const { list, lon0, lat0 } = this.parseGeoJSON(data);
    if (!list || list.length === 0 || lon0 === null || lat0 === null) return;

    this.geoBounds = XRManager.computeLonLatBounds(data, 0);

    this.originLon0 = lon0;
    this.originLat0 = lat0;

    let sum = new Vector3(0, 0, 0);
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
            const point = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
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
        const point = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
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
          const point = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
          if (!Number.isNaN(point.x) && !Number.isNaN(point.z)) {
            sum.addInPlace(new Vector3(point.x, 0, point.z));
            count += 1;
          }
        });
      }
    });

    if (count === 0) return;

    const centroidWorld = sum.scale(1 / count);
    this.worldOffset = centroidWorld.clone().negate();

    this.obstacleMeshes.forEach((m) => {
      if (!m.isDisposed()) m.dispose();
    });
    this.obstacleMeshes.length = 0;
    this.meshByFeatureKey.clear();

    if (this.waterLayer) {
      this.waterLayer.dispose();
      this.waterLayer = null;
    }

    const shouldUseTerrain =
      XRManager.ENABLE_TERRAIN && this.floorMode !== 'tiles' && this.xrMode !== 'ar';
    if (shouldUseTerrain) {
      const geojsonData = data as GeoJSON.FeatureCollection;
      await this.buildTerrain(geojsonData, lon0, lat0);
    } else {
      this.heightmapResult = null;

      if (this.terrainMesh && !this.terrainMesh.isDisposed()) {
        try {
          this.terrainMesh.dispose();
        } catch (_) {}
      }
      this.terrainMesh = null;
    }

    let globalMinX = Number.POSITIVE_INFINITY;
    let globalMaxX = Number.NEGATIVE_INFINITY;
    let globalMinZ = Number.POSITIVE_INFINITY;
    let globalMaxZ = Number.NEGATIVE_INFINITY;

    const textFocusPoint = this.findSceneFocusPoint(list, lon0, lat0);

    list.forEach((feature, idx) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
        const coords: GeoJSONMultiPolygon =
          geom.type === 'Polygon'
            ? [geom.coordinates as GeoJSONPolygon]
            : (geom.coordinates as GeoJSONMultiPolygon);

        const heightMeters = XRManager.resolveHeightMeters(feature.properties);
        const colorHex = XRManager.resolveColorHex(feature.properties);

        const result = this.drawExtruded(coords, lon0, lat0, heightMeters, colorHex);
        if (!result) return;

        const featureKey = XRManager.resolveFeatureKey(feature.properties, idx);
        this.meshByFeatureKey.set(featureKey, result.mesh);

        const label =
          (feature.properties as any)?.name ??
          String((feature.properties as any)?.height ?? 'Building');

        this.interactionManager.registerMesh(result.mesh, label, feature.properties ?? undefined);

        globalMinX = Math.min(globalMinX, result.bbox.minX);
        globalMaxX = Math.max(globalMaxX, result.bbox.maxX);
        globalMinZ = Math.min(globalMinZ, result.bbox.minZ);
        globalMaxZ = Math.max(globalMaxZ, result.bbox.maxZ);
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        const colorHex = XRManager.resolveColorHex(feature.properties);
        const radiusMeters = XRManager.resolveRadiusMeters(feature.properties);
        const elevationMeters = XRManager.resolvePointElevationMeters(feature.properties);
        const textValue = XRManager.resolveTextValue(feature.properties);
        const textSize = XRManager.resolveTextSize(feature.properties);
        const coords: GeoJSONMultiPoint =
          geom.type === 'Point'
            ? ([geom.coordinates as GeoJSONPoint] as GeoJSONMultiPoint)
            : (geom.coordinates as GeoJSONMultiPoint);

        coords.forEach((coord, pointIndex) => {
          const isText = Boolean(textValue);
          if (isText) {
            if (textFocusPoint) {
              const point = this.getWorldPoint(coord, lon0, lat0);
              if (!point) return;
            }
          }
          const mesh = isText
            ? this.drawTextBillboard(
                coord,
                lon0,
                lat0,
                textValue as string,
                textSize,
                elevationMeters,
                colorHex,
              )
            : this.drawPointSphere(coord, lon0, lat0, radiusMeters, elevationMeters, colorHex);
          if (!mesh) return;
          if (isText) {
            // eslint-disable-next-line no-console
          }

          const featureKey = XRManager.resolvePointFeatureKey(
            feature.properties,
            idx,
            geom.type === 'MultiPoint' ? pointIndex : undefined,
            isText ? 'text' : 'circle',
          );
          this.meshByFeatureKey.set(featureKey, mesh);

          const label =
            (feature.properties as any)?.name ??
            (isText ? textValue : String((feature.properties as any)?.radius ?? 'Point'));

          this.interactionManager.registerMesh(mesh, label, feature.properties ?? undefined);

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

    this.bbox = hasValidBounds
      ? { minX: globalMinX, maxX: globalMaxX, minZ: globalMinZ, maxZ: globalMaxZ }
      : null;

    this.centroid = Vector3.Zero();

    const cam = this.cameraManager.current.camera;
    cam.position.set(0, 1.7, 0);

    this.setFloorMode(this.floorMode);

    if (this.heightmapResult && (SceneBuilder as any).floor?.mesh) {
      try {
        (SceneBuilder as any).floor.mesh.isVisible = false;
        (SceneBuilder as any).floor.mesh.setEnabled(false);
      } catch (_) {}
    } else if ((SceneBuilder as any).floor?.mesh) {
      try {
        (SceneBuilder as any).floor.mesh.setEnabled(true);
        (SceneBuilder as any).floor.mesh.isVisible = true;
      } catch (_) {}
    }

    this.hasBuiltOnce = true;

    this.checkAndNotifySceneReady();
  }

  public async updateGeoData(data: unknown): Promise<void> {
    if (!this.hasBuiltOnce || this.meshByFeatureKey.size === 0) {
      await this.loadGeoJSON(data);
      return;
    }

    const { list, lon0, lat0 } = this.parseGeoJSON(data);
    if (!list || list.length === 0 || lon0 === null || lat0 === null) return;

    if (!this.worldOffset) {
      await this.loadGeoJSON(data);
      return;
    }

    const seen = new Set<string>();

    const textFocusPoint = this.findSceneFocusPoint(list, lon0, lat0);

    list.forEach((feature, idx) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
        const featureKey = XRManager.resolveFeatureKey(feature.properties, idx);
        seen.add(featureKey);

        const existingMesh = this.meshByFeatureKey.get(featureKey);

        const heightMeters = XRManager.resolveHeightMeters(feature.properties);
        const colorHex = XRManager.resolveColorHex(feature.properties);

        if (!existingMesh) {
          const coords: GeoJSONMultiPolygon =
            geom.type === 'Polygon'
              ? [geom.coordinates as GeoJSONPolygon]
              : (geom.coordinates as GeoJSONMultiPolygon);

          const result = this.drawExtruded(coords, lon0, lat0, heightMeters, colorHex);
          if (!result) return;

          this.meshByFeatureKey.set(featureKey, result.mesh);

          const label =
            (feature.properties as any)?.name ??
            String((feature.properties as any)?.vr_height ?? 'Building');

          this.interactionManager.registerMesh(result.mesh, label, feature.properties ?? undefined);

          return;
        }

        this.applyColor(existingMesh, colorHex);
        this.applyHeight(existingMesh, heightMeters);

        existingMesh.setEnabled(true);
      }

      if (geom.type === 'Point' || geom.type === 'MultiPoint') {
        const colorHex = XRManager.resolveColorHex(feature.properties);
        const radiusMeters = XRManager.resolveRadiusMeters(feature.properties);
        const elevationMeters = XRManager.resolvePointElevationMeters(feature.properties);
        const textValue = XRManager.resolveTextValue(feature.properties);
        const textSize = XRManager.resolveTextSize(feature.properties);
        const coords: GeoJSONMultiPoint =
          geom.type === 'Point'
            ? ([geom.coordinates as GeoJSONPoint] as GeoJSONMultiPoint)
            : (geom.coordinates as GeoJSONMultiPoint);

        coords.forEach((coord, pointIndex) => {
          const isText = Boolean(textValue);
          const featureKey = XRManager.resolvePointFeatureKey(
            feature.properties,
            idx,
            geom.type === 'MultiPoint' ? pointIndex : undefined,
            isText ? 'text' : 'circle',
          );
          seen.add(featureKey);

          const existingMesh = this.meshByFeatureKey.get(featureKey);

          if (isText) {
            if (textFocusPoint) {
              const point = this.getWorldPoint(coord, lon0, lat0);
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
              ? this.drawTextBillboard(
                  coord,
                  lon0,
                  lat0,
                  textValue as string,
                  textSize,
                  elevationMeters,
                  colorHex,
                )
              : this.drawPointSphere(coord, lon0, lat0, radiusMeters, elevationMeters, colorHex);
            if (!mesh) return;

            if (isText) {
              // eslint-disable-next-line no-console
            }

            this.meshByFeatureKey.set(featureKey, mesh);

            const label =
              (feature.properties as any)?.name ??
              (isText ? textValue : String((feature.properties as any)?.radius ?? 'Point'));

            this.interactionManager.registerMesh(mesh, label, feature.properties ?? undefined);
            return;
          }

          if (!isText) {
            this.applyColor(existingMesh, colorHex);
            this.applyRadius(existingMesh, radiusMeters);
          }
          if (Array.isArray(coord) && coord.length >= 2) {
            const baseY = this.sampleTerrainScaled(coord[0], coord[1]);
            const y = baseY + Math.max(0.01, radiusMeters) + Math.max(0, elevationMeters);
            existingMesh.position.y = y;
          }
          existingMesh.setEnabled(true);
        });
      }
    });

    this.meshByFeatureKey.forEach((mesh, key) => {
      if (!seen.has(key)) {
        if (!mesh.isDisposed()) {
          mesh.setEnabled(false);
        }
      }
    });

    this.setFloorMode(this.floorMode);
  }

  private parseGeoJSON(data: unknown): {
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

  private static resolveHeightMeters(props?: FeatureProperties): number {
    if (!props) return 5;

    const direct = (props as any).vr_height;
    if (Number.isFinite(direct)) return direct;

    const height = (props as any).height;
    if (Number.isFinite(height)) return height;

    const legacy = Number((props as any).initial_uv);
    if (Number.isFinite(legacy) && legacy > 0) return legacy / 10;

    return 5;
  }

  private static resolveColorHex(properties?: FeatureProperties): string {
    const raw = (properties as any)?.vr_color ?? (properties as any)?.color;
    const normalized = XRManager.normalizeColorToHex(raw);
    return normalized ?? '#9ea7bf';
  }

  private static normalizeColorToHex(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const value = raw.trim();
    if (value.length === 0) return null;

    if (value.startsWith('#') && (value.length === 7 || value.length === 9)) {
      return value.length === 9 ? value.substring(0, 7) : value;
    }

    const rgbMatch = value.match(/^rgba?\(([^)]+)\)$/i);
    if (rgbMatch) {
      const parts = rgbMatch[1].split(',').map((p) => Number.parseFloat(p.trim()));
      if (parts.length >= 3 && parts.slice(0, 3).every((v) => Number.isFinite(v))) {
        const r = Math.max(0, Math.min(255, Math.round(parts[0])));
        const g = Math.max(0, Math.min(255, Math.round(parts[1])));
        const b = Math.max(0, Math.min(255, Math.round(parts[2])));
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
          .toString(16)
          .padStart(2, '0')}`;
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const ctx = document.createElement('canvas').getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#000000';
          ctx.fillStyle = value;
          const normalized = ctx.fillStyle;
          const normalizedMatch = normalized.match(/^rgba?\(([^)]+)\)$/i);
          if (normalizedMatch) {
            const parts = normalizedMatch[1].split(',').map((p) => Number.parseFloat(p.trim()));
            if (parts.length >= 3 && parts.slice(0, 3).every((v) => Number.isFinite(v))) {
              const r = Math.max(0, Math.min(255, Math.round(parts[0])));
              const g = Math.max(0, Math.min(255, Math.round(parts[1])));
              const b = Math.max(0, Math.min(255, Math.round(parts[2])));
              return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
                .toString(16)
                .padStart(2, '0')}`;
            }
          }
        }
      } catch (_) {
        return null;
      }
    }

    return null;
  }

  private static resolveRadiusMeters(properties?: FeatureProperties): number {
    const raw = (properties as any)?.vr_radius ?? (properties as any)?.radius;
    const value = Number(raw);
    if (Number.isFinite(value) && value > 0) return value;
    return 2;
  }

  private static resolvePointElevationMeters(properties?: FeatureProperties): number {
    const raw = (properties as any)?.vr_height ?? (properties as any)?.height;
    const value = Number(raw);
    if (Number.isFinite(value)) return value;
    return 1.5;
  }

  private static resolveTextValue(properties?: FeatureProperties): string | null {
    const raw = (properties as any)?.vr_text;
    if (typeof raw === 'string' && raw.trim().length > 0) return raw;
    return null;
  }

  private static resolveTextSize(properties?: FeatureProperties): number {
    const raw = (properties as any)?.vr_text_size;
    const value = Number(raw);
    if (Number.isFinite(value) && value > 0) return value;
    return 64;
  }

  private static resolvePointFeatureKey(
    properties?: FeatureProperties,
    idx?: number,
    pointIndex?: number,
    kind: 'circle' | 'text' = 'circle',
  ): string {
    const base = XRManager.resolveFeatureKey(properties, idx);
    if (pointIndex === undefined || pointIndex === null) return `${base}_${kind}`;
    return `${base}_${kind}_pt_${pointIndex}`;
  }

  private static resolveFeatureKey(properties?: FeatureProperties, idx?: number): string {
    const p = properties as any;

    const stable = p?.vr_id ?? p?.id ?? p?.osm_id ?? p?.fid ?? p?.feature_id ?? p?.name;

    if (stable !== undefined && stable !== null && String(stable).length > 0) {
      return String(stable);
    }

    return `idx_${idx ?? 0}`;
  }

  private findSceneFocusPoint(list: GeoJSONFeature[], lon0: number, lat0: number): Vector3 | null {
    let sumX = 0;
    let sumZ = 0;
    let count = 0;

    list.forEach((feature) => {
      const geom = feature.geometry;
      if (!geom?.coordinates || !geom.type) return;

      const textValue = XRManager.resolveTextValue(feature.properties);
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
            const raw = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
            const point = this.worldOffset ? raw.add(this.worldOffset) : raw;
            if (Number.isFinite(point.x) && Number.isFinite(point.z)) {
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
          if (!Array.isArray(coord) || coord.length < 2) return;
          const raw = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
          const point = this.worldOffset ? raw.add(this.worldOffset) : raw;
          if (Number.isFinite(point.x) && Number.isFinite(point.z)) {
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

  private getWorldPoint(coord: GeoJSONPosition, lon0: number, lat0: number): Vector3 | null {
    if (!Array.isArray(coord) || coord.length < 2) return null;
    const raw = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
    const point = this.worldOffset ? raw.add(this.worldOffset) : raw;
    if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) return null;
    return point;
  }

  private getOrCreateMaterial(colorHex: string): StandardMaterial {
    const key = colorHex.toLowerCase();
    const existing = this.materialCache.get(key);
    if (existing) return existing;

    const mat = new StandardMaterial(`buildingMat_${key}`, this.scene);

    const c = Color3.FromHexString(key);
    mat.diffuseColor = c.clone();
    mat.emissiveColor = c.scale(0.15);

    mat.specularColor.set(0, 0, 0);
    mat.backFaceCulling = false;

    this.materialCache.set(key, mat);
    return mat;
  }

  private getOrCreateTextMaterial(
    text: string,
    textSize: number,
    colorHex: string,
  ): StandardMaterial | null {
    const sizeKey = Math.max(8, Math.round(textSize));
    const key = `${colorHex.toLowerCase()}|${sizeKey}|${text}`;
    const existing = this.textMaterialCache.get(key);
    if (existing) return existing;

    if (this.textMaterialCache.size >= XRManager.MAX_TEXT_MATERIALS) return null;

    const texWidth = 512;
    const texHeight = 256;
    const texture = new DynamicTexture(
      `text-label-texture-${this.textMaterialCache.size}`,
      { width: texWidth, height: texHeight },
      this.scene,
      false,
    );
    texture.hasAlpha = true;
    texture.drawText(
      text,
      null,
      texHeight * 0.7,
      `bold ${Math.max(24, Math.round(sizeKey * 2.5))}px Inter`,
      colorHex,
      'transparent',
      true,
    );

    const mat = new StandardMaterial(`text-label-mat-${this.textMaterialCache.size}`, this.scene);
    mat.diffuseTexture = texture;
    mat.emissiveTexture = texture;
    mat.opacityTexture = texture;
    mat.disableLighting = true;
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    mat.fogEnabled = false;
    mat.disableDepthWrite = true;

    this.textMaterialCache.set(key, mat);
    return mat;
  }

  private applyColor(mesh: Mesh, colorHex: string): void {
    mesh.material = this.getOrCreateMaterial(colorHex);
  }

  private applyHeight(mesh: Mesh, heightMeters: number): void {
    const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
    const indices = mesh.getIndices();

    if (!positions || !indices || indices.length === 0) return;

    const updatedPositions = positions.slice();

    for (let i = 0; i < updatedPositions.length; i += 6) {
      updatedPositions[i + 4] = heightMeters;
    }

    mesh.updateVerticesData(VertexBuffer.PositionKind, updatedPositions, true);

    const normals: number[] = [];
    VertexData.ComputeNormals(updatedPositions, indices, normals);
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals, true);
  }

  private applyRadius(mesh: Mesh, radiusMeters: number): void {
    if (!Number.isFinite(radiusMeters) || radiusMeters <= 0) return;

    const metadata = (mesh.metadata ?? {}) as any;
    const baseRadius = Number(metadata.xrSphereBaseRadius);

    if (!Number.isFinite(baseRadius) || baseRadius <= 0) {
      metadata.xrSphereBaseRadius = radiusMeters;
      mesh.metadata = metadata;
      return;
    }

    const scale = radiusMeters / baseRadius;
    mesh.scaling.setAll(scale);
    metadata.xrSphereRadius = radiusMeters;
    mesh.metadata = metadata;
  }

  private drawPointSphere(
    coord: GeoJSONPosition,
    lon0: number,
    lat0: number,
    radiusMeters: number,
    elevationMeters: number,
    colorHex: string,
  ): Mesh | null {
    if (!Array.isArray(coord) || coord.length < 2) return null;

    const raw = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
    const point = this.worldOffset ? raw.add(this.worldOffset) : raw;
    if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) return null;

    const baseY = this.sampleTerrainScaled(coord[0], coord[1]);
    const y = baseY + Math.max(0.01, radiusMeters) + Math.max(0, elevationMeters);

    const sphere = MeshBuilder.CreateSphere(
      'circle-point',
      { diameter: Math.max(0.01, radiusMeters * 2), segments: 16 },
      this.scene,
    );
    sphere.parent = this.contentRoot;
    sphere.position.set(point.x, y, point.z);
    sphere.material = this.getOrCreateMaterial(colorHex);

    const metadata = (sphere.metadata ?? {}) as any;
    metadata.xrSphereBaseRadius = radiusMeters;
    metadata.xrSphereRadius = radiusMeters;
    sphere.metadata = metadata;

    this.obstacleMeshes.push(sphere);
    this.cullingManager.registerMesh(sphere, sphere.position.clone());

    return sphere;
  }

  private drawTextBillboard(
    coord: GeoJSONPosition,
    lon0: number,
    lat0: number,
    text: string,
    textSize: number,
    elevationMeters: number,
    colorHex: string,
  ): Mesh | null {
    if (!Array.isArray(coord) || coord.length < 2) return null;

    const raw = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
    const point = this.worldOffset ? raw.add(this.worldOffset) : raw;
    if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) return null;

    const baseY = this.sampleTerrainScaled(coord[0], coord[1]);
    const y = baseY + Math.max(0, elevationMeters) + XRManager.TEXT_ELEVATION_BOOST;

    const sizeScale = Math.max(1, textSize / 32) * XRManager.TEXT_SIZE_SCALE;
    const width = Math.max(2.5, text.length * 0.5) * sizeScale;
    const height = Math.max(0.6, width * 0.4);

    const mat = this.getOrCreateTextMaterial(text, textSize, colorHex);
    if (!mat) return null;

    const plane = MeshBuilder.CreatePlane('text-label', { width, height }, this.scene);
    plane.parent = this.contentRoot;
    plane.position.set(point.x, y + height * 0.5, point.z);
    plane.billboardMode = Mesh.BILLBOARDMODE_Y;
    plane.renderingGroupId = 2;
    plane.alwaysSelectAsActiveMesh = true;
    plane.isPickable = false;
    plane.material = mat;

    this.obstacleMeshes.push(plane);
    this.cullingManager.registerMesh(plane, plane.position.clone());

    return plane;
  }

  private drawExtruded(
    coords: GeoJSONMultiPolygon,
    lon0: number,
    lat0: number,
    height: number,
    colorHex: string,
  ): ExtrudeResult {
    const ring = coords[0]?.[0];
    if (!Array.isArray(ring) || ring.length < 3) return null;

    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minZ = Number.POSITIVE_INFINITY;
    let maxZ = Number.NEGATIVE_INFINITY;

    const pts: Vector3[] = [];

    for (const coord of ring) {
      if (Array.isArray(coord) && coord.length >= 2) {
        const raw = this.convertLonLatToWorld(coord[0], coord[1], lon0, lat0);
        const point = this.worldOffset ? raw.add(this.worldOffset) : raw;

        if (!Number.isNaN(point.x) && !Number.isNaN(point.z)) {
          pts.push(point);

          minX = Math.min(minX, point.x);
          maxX = Math.max(maxX, point.x);
          minZ = Math.min(minZ, point.z);
          maxZ = Math.max(maxZ, point.z);
        }
      }
    }

    if (pts.length < 3) return null;

    let cx = 0;
    let cz = 0;

    for (const pt of pts) {
      cx += pt.x;
      cz += pt.z;
    }

    const center = new Vector3(cx / pts.length, 0, cz / pts.length);

    let lonSum = 0;
    let latSum = 0;
    let count = 0;
    for (const coord of ring) {
      if (Array.isArray(coord) && coord.length >= 2) {
        lonSum += coord[0];
        latSum += coord[1];
        count += 1;
      }
    }
    const lonC = count > 0 ? lonSum / count : lon0;
    const latC = count > 0 ? latSum / count : lat0;
    const baseY = this.sampleTerrainScaled(lonC, latC);

    const positions: number[] = [];
    const indices: number[] = [];

    for (const point of pts) {
      positions.push(point.x, baseY, point.z, point.x, baseY + height, point.z);
    }

    const n = pts.length;

    for (let i = 0; i < n; i += 1) {
      const nextIndex = (i + 1) % n;
      const i0 = i * 2;
      const i1 = nextIndex * 2;

      indices.push(i0, i1, i1 + 1, i0, i1 + 1, i0 + 1);
    }

    const mesh = new Mesh('building', this.scene);
    mesh.parent = this.contentRoot;
    const vertexData = new VertexData();

    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = [];

    VertexData.ComputeNormals(positions, indices, vertexData.normals);
    vertexData.applyToMesh(mesh, true);

    mesh.material = this.getOrCreateMaterial(colorHex);

    this.obstacleMeshes.push(mesh);
    this.cullingManager.registerMesh(mesh, center);

    const bbox: BBox = { minX, maxX, minZ, maxZ };

    return { mesh, center, bbox };
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraManager.switch(mode);
  }

  public setFloorMode(mode: 'basic' | 'bbox' | 'tiles'): void {
    this.floorMode = mode;

    if (!SceneBuilder.floor) return;

    if (mode === 'tiles' && this.terrainMesh) {
      try {
        this.terrainMesh.dispose();
      } catch (_) {}
      this.terrainMesh = null;
      this.heightmapResult = null;

      if (this.waterLayer) {
        try {
          this.waterLayer.dispose();
        } catch (_) {}
        this.waterLayer = null;
      }
    }

    if (this.heightmapResult && this.terrainMesh) {
      if ((SceneBuilder as any).floor?.mesh) {
        try {
          (SceneBuilder as any).floor.mesh.isVisible = false;
          (SceneBuilder as any).floor.mesh.setEnabled(false);
        } catch (_) {}
      }
      if (this.xrHelper?.teleportation && this.xrMode === 'vr') {
        try {
          this.xrHelper.teleportation.addFloorMesh(this.terrainMesh);
        } catch (_) {}
      }
      return;
    }

    if (mode === 'basic') {
      SceneBuilder.floor.createBasicFloor();
    } else if (mode === 'bbox' && this.bbox) {
      const { minX, maxX, minZ, maxZ } = this.bbox;
      SceneBuilder.floor.createBBoxFloor(minX, maxX, minZ, maxZ);
    } else if (mode === 'tiles') {
      const geoFloorBounds =
        this.geoBounds && this.originLon0 !== null && this.originLat0 !== null
          ? XRManager.computeWorldXZBoundsFromGeoBounds(
              this.geoBounds,
              this.originLon0,
              this.originLat0,
              this.worldOffset,
              mode,
            )
          : null;

      if (geoFloorBounds) {
        SceneBuilder.floor.createBBoxFloor(
          geoFloorBounds.minX,
          geoFloorBounds.maxX,
          geoFloorBounds.minZ,
          geoFloorBounds.maxZ,
        );
      } else if (this.bbox) {
        const { minX, maxX, minZ, maxZ } = this.bbox;
        SceneBuilder.floor.createBBoxFloor(minX, maxX, minZ, maxZ);
      } else {
        SceneBuilder.floor.createTilesFloor();
      }
    }

    if (
      mode === 'tiles' &&
      this.geoBounds &&
      (this.bbox || (this.originLon0 !== null && this.originLat0 !== null))
    ) {
      const floorMesh = SceneBuilder.floor.mesh;
      const worldBounds =
        this.originLon0 !== null && this.originLat0 !== null
          ? XRManager.computeWorldXZBoundsFromGeoBounds(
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

      const overlayRequestId = (this.terrainMapOverlayRequestId += 1);
      this.disposeTerrainMapOverlays();

      const detailScale = 0.45;
      const centerLon = (this.geoBounds.minLon + this.geoBounds.maxLon) / 2;
      const centerLat = (this.geoBounds.minLat + this.geoBounds.maxLat) / 2;
      const spanLon = (this.geoBounds.maxLon - this.geoBounds.minLon) * detailScale;
      const spanLat = (this.geoBounds.maxLat - this.geoBounds.minLat) * detailScale;
      const detailBounds = {
        minLon: centerLon - spanLon / 2,
        maxLon: centerLon + spanLon / 2,
        minLat: centerLat - spanLat / 2,
        maxLat: centerLat + spanLat / 2,
      };
      const detailWorldSize = {
        width: widthMeters * detailScale,
        height: heightMeters * detailScale,
      };

      this.pendingTileLoad += 2;

      createTerrainMapOverlay({
        scene: this.scene,
        style: '/data/map_style.json',
        bounds: this.geoBounds,
        worldCenterXZ: { x: centerX, z: centerZ },
        worldSizeMeters: { width: widthMeters, height: heightMeters },
        y: -0.095,
        maxTextureSizePx: 3072,
        tileSizePx: 256,
        maxTilesPerAxis: 12,
        anisotropyLevel: 8,
        zOffset: -2,
        debugLabel: 'xr-tiles-floor-overlay',
      })
        .then((overlay) => {
          if (!overlay) {
            this.pendingTileLoad -= 1;
            this.checkAndNotifySceneReady();
            return;
          }
          if (overlayRequestId !== this.terrainMapOverlayRequestId) {
            try {
              overlay.dispose();
            } catch (_) {}
            this.pendingTileLoad -= 1;
            this.checkAndNotifySceneReady();
            return;
          }
          overlay.parent = this.contentRoot;
          this.terrainMapOverlay = overlay;
          this.obstacleMeshes.push(overlay);

          if (floorMesh) {
            try {
              floorMesh.setEnabled(true);
              floorMesh.isPickable = false;
              floorMesh.isVisible = true;

              (floorMesh as any).visibility = this.xrMode === 'ar' ? 1 : 0;
            } catch (_) {}
          }

          this.pendingTileLoad -= 1;
          this.checkAndNotifySceneReady();
        })
        .catch(() => {
          this.pendingTileLoad -= 1;
          this.checkAndNotifySceneReady();
        });

      createTerrainMapOverlay({
        scene: this.scene,
        style: '/data/map_style.json',
        bounds: detailBounds,
        worldCenterXZ: { x: centerX, z: centerZ },
        worldSizeMeters: detailWorldSize,
        y: -0.094,
        maxTextureSizePx: 4096,
        tileSizePx: 256,
        maxTilesPerAxis: 8,
        anisotropyLevel: 16,
        zOffset: -3,
        debugLabel: 'xr-tiles-floor-overlay-detail',
      })
        .then((overlay) => {
          if (!overlay) {
            this.pendingTileLoad -= 1;
            this.checkAndNotifySceneReady();
            return;
          }
          if (overlayRequestId !== this.terrainMapOverlayRequestId) {
            try {
              overlay.dispose();
            } catch (_) {}
            this.pendingTileLoad -= 1;
            this.checkAndNotifySceneReady();
            return;
          }

          overlay.parent = this.contentRoot;
          this.terrainMapOverlayDetail = overlay;
          this.terrainMapOverlayDetailCenter = new Vector3(centerX, -0.094, centerZ);
          this.terrainMapOverlayDetailSize = {
            width: detailWorldSize.width,
            height: detailWorldSize.height,
          };
          this.obstacleMeshes.push(overlay);
          this.attachTerrainMapOverlayDetailObserver();
          this.updateTerrainMapOverlayDetailVisibility();

          this.pendingTileLoad -= 1;
          this.checkAndNotifySceneReady();
        })
        .catch(() => {
          this.pendingTileLoad -= 1;
          this.checkAndNotifySceneReady();
        });
    }

    if (this.xrMode !== 'ar' && this.xrHelper?.teleportation && SceneBuilder.floor.mesh) {
      SceneBuilder.floor.mesh.isPickable = false;
      this.xrHelper.teleportation.addFloorMesh(SceneBuilder.floor.mesh);
    }

    if (this.xrMode === 'ar' && SceneBuilder.floor.mesh) {
      try {
        SceneBuilder.floor.mesh.parent = this.contentRoot;
        SceneBuilder.floor.mesh.setEnabled(true);
        SceneBuilder.floor.mesh.isVisible = true;
      } catch (_) {}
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

  private setupARSession(): void {
    // eslint-disable-next-line no-console

    this.arPlacementDone = false;
    this.arContentOffset = Vector3.Zero();

    try {
      this.contentRoot.setEnabled(true);
      if (this.arCurrentScale === null) {
        this.arCurrentScale = this.arInitialScale;
      }
      this.contentRoot.scaling.setAll(this.arCurrentScale);
    } catch (_) {}

    this.enableARDomOverlay();
    this.setARDomOverlayPointerEvents(true);
    // eslint-disable-next-line no-console

    this.attachARPointerHandlers();
    // eslint-disable-next-line no-console

    this.placeContentInFrontOfCamera();

    this.ensureAROverlayControls();

    this.enableARPhysicalMovementAmplifier();
    // eslint-disable-next-line no-console
  }

  private teardownARSession(): void {
    this.detachARPointerHandlers();

    this.teardownAROverlayControls();

    this.arPlacementDone = false;
    this.arContentOffset = Vector3.Zero();
    this.setARDomOverlayPointerEvents(false);
    this.disableARPhysicalMovementAmplifier();

    try {
      this.contentRoot.setEnabled(true);
      this.contentRoot.isVisible = true;
      this.contentRoot.parent = null;
      this.contentRoot.position.set(0, 0, 0);
      this.contentRoot.rotationQuaternion = Quaternion.Identity();
    } catch (_) {}

    SceneBuilder.buildBaseEnvironment(this.scene);
  }

  private placeContentInFrontOfCamera(distance: number = 1.8): void {
    // eslint-disable-next-line no-console

    const xrCamera = this.xrHelper?.baseExperience?.camera;
    const cam = xrCamera ?? this.scene.activeCamera;
    if (!cam || !this.contentRoot) {
      // eslint-disable-next-line no-console
      return;
    }

    const target = xrCamera?.getFrontPosition
      ? xrCamera.getFrontPosition(distance)
      : cam.position.add(cam.getDirection(Vector3.Forward()).normalize().scale(distance));

    target.y = cam.position.y + this.arPlacementYOffset;

    // eslint-disable-next-line no-console

    const prev = this.contentRoot.position.clone();

    this.contentRoot.parent = null;
    this.contentRoot.position.copyFrom(target);
    this.contentRoot.rotationQuaternion = Quaternion.Identity();
    this.arContentOffset = Vector3.Zero();

    const delta = this.contentRoot.position.subtract(prev);
    this.cullingManager.translateCullingCenters(delta);

    this.arPlacementDone = true;
    this.arSliderBaseY = this.contentRoot.position.y;

    try {
      if (this.arCurrentScale === null) {
        this.arCurrentScale = this.arInitialScale;
      }
      this.contentRoot.scaling.setAll(this.arCurrentScale);
      this.updateARPanningBounds();
    } catch (_) {}

    // eslint-disable-next-line no-console
  }

  private updateARPanningBounds(): void {
    if (!this.contentRoot) return;

    const { min, max } = this.contentRoot.getHierarchyBoundingVectors(true);
    const sizeX = Math.max(1e-3, max.x - min.x);
    const sizeZ = Math.max(1e-3, max.z - min.z);

    const limitX = Math.max(1, Math.min(200, sizeX * 0.25));
    const limitZ = Math.max(1, Math.min(200, sizeZ * 0.25));

    this.arPanLimitX = limitX;
    this.arPanLimitZ = limitZ;
    this.clampARContentOffset();
  }

  private moveContentByScreenDelta(dx: number, dy: number): void {
    if (!this.contentRoot) return;

    const xrCamera = this.xrHelper?.baseExperience?.camera;
    const cam = xrCamera ?? this.scene.activeCamera;
    if (!cam) return;

    const panSpeed = this.getARPanSpeed();

    const right = cam.getDirection(Vector3.Right());
    const forward = cam.getDirection(Vector3.Forward());

    right.y = 0;
    forward.y = 0;

    if (right.lengthSquared() > 1e-6) right.normalize();
    if (forward.lengthSquared() > 1e-6) forward.normalize();

    const panDelta = right.scale(-dx * panSpeed).add(forward.scale(-dy * panSpeed));
    const basePosition = this.contentRoot.position.subtract(this.arContentOffset);
    const nextOffset = this.arContentOffset.add(panDelta);

    nextOffset.x = Math.max(-this.arPanLimitX, Math.min(this.arPanLimitX, nextOffset.x));
    nextOffset.z = Math.max(-this.arPanLimitZ, Math.min(this.arPanLimitZ, nextOffset.z));

    this.arContentOffset = nextOffset;
    this.contentRoot.position.copyFrom(basePosition.add(this.arContentOffset));
  }

  private enableARDomOverlay(): void {
    if (!this.xrHelper) return;

    const canvas = this.scene.getEngine().getRenderingCanvas();
    const element = this.arDomOverlayElement ?? canvas;
    if (!element) return;

    try {
      const featuresManager = this.xrHelper.baseExperience.featuresManager;
      featuresManager.enableFeature(WebXRFeatureName.DOM_OVERLAY, 'latest', {
        element,

        supressXRSelectEvents: false,
      } as any);
    } catch (_) {}
  }

  private setARDomOverlayPointerEvents(enabled: boolean): void {
    const el = this.arDomOverlayElement as HTMLElement | null;
    if (!el) return;
    el.style.pointerEvents = enabled ? 'auto' : 'none';
  }

  private attachARPointerHandlers(): void {
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (!canvas) return;

    const targetEl = (this.arDomOverlayElement ?? canvas) as HTMLElement;
    if (!targetEl) return;

    const extraSurfaces: HTMLElement[] = [];
    if (targetEl !== canvas) {
      extraSurfaces.push(canvas);
    }

    this.interactionManager.attachARScreenGestures({
      surface: targetEl,
      extraSurfaces,
      coordinateSpaceEl: canvas,
      includeWindow: true,

      isARActive: () =>
        this.xrMode === 'ar' &&
        !!this.xrHelper?.baseExperience?.sessionManager?.session &&
        !this.arInteractionsBlocked,

      isPlacementDone: () => this.arPlacementDone,

      ensurePlacement: () => {
        if (!this.arPlacementDone) this.placeContentInFrontOfCamera();
      },

      onTap: (localX, localY) => {
        this.performARRaycast(localX, localY);
      },

      onPanDelta: (dx, dy) => {
        this.moveContentByScreenDelta(dx, dy);
      },

      onPinchDelta: (delta) => {
        this.applyARPinchZoomScale(delta);
      },

      tapMaxMovePx: this.arTapThreshold,
      panStartThresholdPx: 6,
      pinchMinDeltaPx: 0.5,
    });
  }

  private detachARPointerHandlers(): void {
    this.interactionManager.detachARScreenGestures();
  }

  private applyARPinchZoomScale(pinchDeltaPx: number): void {
    if (!this.contentRoot) return;
    if (!Number.isFinite(pinchDeltaPx)) return;

    if (Math.abs(pinchDeltaPx) < 0.5) return;

    const zoomSensitivity = 0.003;
    const factor = 1 + pinchDeltaPx * zoomSensitivity;
    const prevScale = this.getARCurrentScale();

    let next = prevScale * factor;
    next = Math.max(this.arMinScale, Math.min(this.arMaxScale, next));

    this.arCurrentScale = next;

    try {
      const basePosition = this.contentRoot.position.subtract(this.arContentOffset);
      const scaleRatio =
        Number.isFinite(prevScale) && prevScale > 0 ? next / prevScale : 1;
      if (Number.isFinite(scaleRatio) && scaleRatio > 0) {
        this.arContentOffset.scaleInPlace(scaleRatio);
        this.contentRoot.position.copyFrom(basePosition.add(this.arContentOffset));
      }
      this.contentRoot.scaling.setAll(this.arCurrentScale);
      this.updateARPanningBounds();
    } catch (_) {}
  }

  private performARRaycast(screenX: number, screenY: number): void {
    const engine = this.scene.getEngine();
    const canvas = engine.getRenderingCanvas();

    if (!canvas) {
      // eslint-disable-next-line no-console
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const clientX = rect.left + screenX;
    const clientY = rect.top + screenY;
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : rect.width;
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : rect.height;
    const scaleX = viewportWidth > 0 ? engine.getRenderWidth() / viewportWidth : 1;
    const scaleY = viewportHeight > 0 ? engine.getRenderHeight() / viewportHeight : 1;
    const renderX = clientX * scaleX;
    const renderY = clientY * scaleY;

    // eslint-disable-next-line no-console

    const mesh = this.pickInteractiveMeshFromScreenPoint(clientX, clientY, { useViewport: true });

    if (mesh) {
      // eslint-disable-next-line no-console
      this.selectMesh(mesh);
    } else {
      // eslint-disable-next-line no-console
      // eslint-disable-next-line no-console
    }
  }

  private ensureAROverlayControls(): void {
    if (typeof document === 'undefined') return;
    if (this.arControlOverlayEl) return;

    const container =
      (this.arDomOverlayElement as HTMLElement | null) ?? document.body ?? document.documentElement;
    if (!container) return;

    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.right = '0';
    overlay.style.bottom = '0';
    overlay.style.padding = '16px 18px 18px';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'row';
    overlay.style.alignItems = 'flex-end';
    overlay.style.justifyContent = 'space-between';
    overlay.style.gap = '16px';
    overlay.style.zIndex = '2147483645';
    overlay.style.pointerEvents = 'none';
    overlay.style.userSelect = 'none';
    overlay.style.touchAction = 'none';

    const pad = document.createElement('div');
    pad.style.width = '112px';
    pad.style.height = '112px';
    pad.style.borderRadius = '50%';
    pad.style.background = 'rgba(15, 23, 42, 0.72)';
    pad.style.border = '1px solid rgba(251, 225, 134, 0.18)';
    pad.style.boxShadow = '0 10px 22px rgba(0,0,0,0.35)';
    pad.style.display = 'flex';
    pad.style.alignItems = 'center';
    pad.style.justifyContent = 'center';
    pad.style.pointerEvents = 'auto';

    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    canvas.style.width = '96px';
    canvas.style.height = '96px';
    canvas.style.cursor = 'grab';
    canvas.style.pointerEvents = 'auto';
    pad.appendChild(canvas);

    const slider = document.createElement('div');
    const sliderHeight = 260;
    const sliderWidth = 64;
    const indicatorWidth = 48;
    const indicatorHeight = 44;
    const dotSize = 4;
    const dotInset = 6;
    const trackWidth = 18;
    const baseUrl = import.meta.env.BASE_URL ?? '/';
    const uiBase = `${baseUrl}xr/UI/`;

    slider.style.width = `${sliderWidth}px`;
    slider.style.height = `${sliderHeight}px`;
    slider.style.position = 'relative';
    slider.style.display = 'flex';
    slider.style.alignItems = 'stretch';
    slider.style.justifyContent = 'center';
    slider.style.pointerEvents = 'auto';
    slider.style.touchAction = 'none';
    slider.style.userSelect = 'none';
    slider.style.marginLeft = 'auto';

    const trackTopContainer = document.createElement('div');
    trackTopContainer.style.position = 'absolute';
    trackTopContainer.style.left = '50%';
    trackTopContainer.style.top = '0';
    trackTopContainer.style.transform = 'translateX(-50%)';
    trackTopContainer.style.width = `${trackWidth}px`;
    trackTopContainer.style.height = '100%';
    trackTopContainer.style.overflow = 'hidden';
    trackTopContainer.style.pointerEvents = 'none';

    const trackTop = document.createElement('img');
    trackTop.src = `${uiBase}yellow-slider.svg`;
    trackTop.alt = '';
    trackTop.style.position = 'absolute';
    trackTop.style.left = '0';
    trackTop.style.top = '0';
    trackTop.style.width = `${trackWidth}px`;
    trackTop.style.height = `${sliderHeight}px`;
    trackTop.style.pointerEvents = 'none';
    trackTopContainer.appendChild(trackTop);

    const fillContainer = document.createElement('div');
    fillContainer.style.position = 'absolute';
    fillContainer.style.left = '50%';
    fillContainer.style.bottom = '0';
    fillContainer.style.transform = 'translateX(-50%)';
    fillContainer.style.width = `${trackWidth}px`;
    fillContainer.style.height = '0px';
    fillContainer.style.overflow = 'hidden';
    fillContainer.style.pointerEvents = 'none';

    const fill = document.createElement('img');
    fill.src = `${uiBase}blue-slider.svg`;
    fill.alt = '';
    fill.style.position = 'absolute';
    fill.style.left = '0';
    fill.style.bottom = '0';
    fill.style.width = `${trackWidth}px`;
    fill.style.height = `${sliderHeight}px`;
    fill.style.display = 'block';
    fill.style.pointerEvents = 'none';
    fillContainer.appendChild(fill);

    const yellowDot = document.createElement('div');
    yellowDot.style.position = 'absolute';
    yellowDot.style.left = '50%';
    yellowDot.style.top = `${dotInset}px`;
    yellowDot.style.width = `${dotSize}px`;
    yellowDot.style.height = `${dotSize}px`;
    yellowDot.style.transform = 'translateX(-50%)';
    yellowDot.style.borderRadius = '50%';
    yellowDot.style.background = '#004494';
    yellowDot.style.pointerEvents = 'none';
    yellowDot.style.opacity = '1';

    const blueDot = document.createElement('div');
    blueDot.style.position = 'absolute';
    blueDot.style.left = '50%';
    blueDot.style.bottom = `${dotInset}px`;
    blueDot.style.width = `${dotSize}px`;
    blueDot.style.height = `${dotSize}px`;
    blueDot.style.transform = 'translateX(-50%)';
    blueDot.style.borderRadius = '50%';
    blueDot.style.background = '#FBE186';
    blueDot.style.pointerEvents = 'none';
    blueDot.style.opacity = '1';

    const handle = document.createElement('img');
    handle.src = `${uiBase}handle.svg`;
    handle.alt = '';
    handle.style.position = 'absolute';
    handle.style.left = '50%';
    handle.style.width = '48px';
    handle.style.height = '8px';
    handle.style.transform = 'translateX(-50%)';
    handle.style.pointerEvents = 'none';

    const indicator = document.createElement('div');
    indicator.style.position = 'absolute';
    indicator.style.left = `${-(indicatorWidth + 10)}px`;
    indicator.style.width = `${indicatorWidth}px`;
    indicator.style.height = `${indicatorHeight}px`;
    indicator.style.display = 'flex';
    indicator.style.alignItems = 'center';
    indicator.style.justifyContent = 'center';
    indicator.style.pointerEvents = 'none';
    indicator.style.opacity = '0';
    indicator.style.transition = 'opacity 180ms ease';

    const indicatorBg = document.createElement('img');
    indicatorBg.src = `${uiBase}value-indicator.svg`;
    indicatorBg.alt = '';
    indicatorBg.style.position = 'absolute';
    indicatorBg.style.left = '0';
    indicatorBg.style.top = '0';
    indicatorBg.style.width = '100%';
    indicatorBg.style.height = '100%';
    indicatorBg.style.pointerEvents = 'none';

    const indicatorText = document.createElement('div');
    indicatorText.style.position = 'relative';
    indicatorText.style.fontFamily = 'Inter, system-ui, -apple-system, Segoe UI, sans-serif';
    indicatorText.style.fontWeight = '700';
    indicatorText.style.fontSize = '12px';
    indicatorText.style.lineHeight = '1';
    indicatorText.style.color = '#ECF2F3';
    indicatorText.style.pointerEvents = 'none';

    indicator.appendChild(indicatorBg);
    indicator.appendChild(indicatorText);

    slider.appendChild(trackTopContainer);
    slider.appendChild(fillContainer);
    slider.appendChild(yellowDot);
    slider.appendChild(blueDot);
    slider.appendChild(handle);
    slider.appendChild(indicator);

    overlay.appendChild(pad);
    overlay.appendChild(slider);
    container.appendChild(overlay);

    this.arControlOverlayEl = overlay;
    this.arControlCanvas = canvas;
    this.arControlSlider = slider;
    this.arControlCtx = canvas.getContext('2d');

    this.drawARControlPad();

    const orientationHint = document.createElement('div');
    orientationHint.style.position = 'fixed';
    orientationHint.style.inset = '0';
    orientationHint.style.display = 'none';
    orientationHint.style.alignItems = 'center';
    orientationHint.style.justifyContent = 'center';
    orientationHint.style.background = 'rgba(0, 0, 0, 0.5)';
    orientationHint.style.zIndex = '2147483647';
    orientationHint.style.pointerEvents = 'none';
    orientationHint.style.touchAction = 'none';
    orientationHint.innerHTML = `
      <div class="xr-rotate-card">
        <div class="xr-rotate-icon">
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="16" y="6" width="24" height="44" rx="6" stroke="#ECF2F3" stroke-width="3"/>
            <rect x="18" y="10" width="20" height="34" rx="3" fill="#ECF2F3" opacity="0.12"/>
            <circle cx="28" cy="46" r="2" fill="#ECF2F3"/>
          </svg>
        </div>
        <div class="xr-rotate-text">Rotate device</div>
      </div>
    `;
    container.appendChild(orientationHint);
    this.arOrientationHintEl = orientationHint;

    if (!document.getElementById('xr-rotate-style')) {
      const styleEl = document.createElement('style');
      styleEl.id = 'xr-rotate-style';
      styleEl.textContent = `
        .xr-rotate-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          padding: 16px 18px;
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.8);
          border: 1px solid rgba(255,255,255,0.12);
          box-shadow: 0 10px 24px rgba(0,0,0,0.35);
          color: #ECF2F3;
          font-family: Inter, system-ui, -apple-system, Segoe UI, sans-serif;
          font-weight: 600;
          font-size: 14px;
        }
        .xr-rotate-icon {
          width: 56px;
          height: 56px;
          display: grid;
          place-items: center;
          animation: xr-rotate-pulse 1.6s ease-in-out infinite;
        }
        @keyframes xr-rotate-pulse {
          0% { transform: rotate(0deg); opacity: 0.7; }
          50% { transform: rotate(90deg); opacity: 1; }
          100% { transform: rotate(0deg); opacity: 0.7; }
        }
      `;
      document.head.appendChild(styleEl);
    }

    const updateOrientationHint = (): void => {
      if (!this.arOrientationHintEl) return;
      const isPortrait =
        typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
      this.arInteractionsBlocked = isPortrait;
      this.arOrientationHintEl.style.display = isPortrait ? 'flex' : 'none';
      this.arOrientationHintEl.style.pointerEvents = isPortrait ? 'auto' : 'none';
    };
    this.arOrientationHandler = updateOrientationHint;
    window.addEventListener('resize', updateOrientationHint);
    window.addEventListener('orientationchange', updateOrientationHint as EventListener);
    updateOrientationHint();

    canvas.addEventListener(
      'pointerdown',
      (e) => {
        this.arPanPointerId = e.pointerId;
        canvas.style.cursor = 'grabbing';
        this.updateARPanVectorFromPointer(e);
        this.startARPanLoop();
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_) {}
        try {
          e.stopPropagation();
        } catch (_) {}
        e.preventDefault();
      },
      { passive: false },
    );

    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (this.arPanPointerId !== e.pointerId) return;
        this.updateARPanVectorFromPointer(e);
        try {
          e.stopPropagation();
        } catch (_) {}
        e.preventDefault();
      },
      { passive: false },
    );

    const endPan = (e: PointerEvent): void => {
      if (this.arPanPointerId !== e.pointerId) return;
      this.arPanPointerId = null;
      this.arPanVector = null;
      this.drawARControlPad();
      canvas.style.cursor = 'grab';
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
      try {
        e.stopPropagation();
      } catch (_) {}
      e.preventDefault();
    };

    canvas.addEventListener('pointerup', endPan, { passive: false });
    canvas.addEventListener('pointercancel', endPan, { passive: false });

    const showIndicator = (): void => {
      indicator.style.opacity = '1';
      if (this.arSliderIndicatorTimer !== null) {
        window.clearTimeout(this.arSliderIndicatorTimer);
      }
      this.arSliderIndicatorTimer = window.setTimeout(() => {
        indicator.style.opacity = '0';
        this.arSliderIndicatorTimer = null;
      }, 1200);
    };

    const splitGap = 12;
    const updateSliderVisuals = (t: number): void => {
      const clamped = Math.max(0, Math.min(1, t));
      const heightPx = slider.getBoundingClientRect().height;
      const handleY = heightPx - heightPx * clamped;
      const topHeight = Math.max(0, handleY - splitGap / 2);
      const bottomHeight = Math.max(0, heightPx - handleY - splitGap / 2);
      trackTopContainer.style.height = `${topHeight}px`;
      fillContainer.style.height = `${bottomHeight}px`;
      yellowDot.style.opacity = topHeight > dotInset + dotSize ? '1' : '0';
      blueDot.style.opacity = bottomHeight > dotInset + dotSize ? '1' : '0';
      handle.style.top = `${handleY - handle.offsetHeight / 2}px`;
      indicator.style.top = `${handleY - indicatorHeight / 2}px`;
      indicatorText.textContent = String(Math.round(clamped * 100));
    };

    const setSliderFromPointer = (e: PointerEvent): void => {
      const rect = slider.getBoundingClientRect();
      const localY = Math.min(rect.bottom, Math.max(rect.top, e.clientY));
      const t = (rect.bottom - localY) / Math.max(1, rect.height);
      this.arSliderValue = Math.max(0, Math.min(1, t));
      updateSliderVisuals(this.arSliderValue);
      this.applyARZoomFromSlider(this.arSliderValue);
      showIndicator();
    };

    slider.addEventListener(
      'pointerdown',
      (e) => {
        this.arSliderPointerId = e.pointerId;
        try {
          slider.setPointerCapture(e.pointerId);
        } catch (_) {}
        setSliderFromPointer(e);
        try {
          e.stopPropagation();
        } catch (_) {}
        e.preventDefault();
      },
      { passive: false },
    );

    slider.addEventListener(
      'pointermove',
      (e) => {
        if (this.arSliderPointerId !== e.pointerId) return;
        setSliderFromPointer(e);
        try {
          e.stopPropagation();
        } catch (_) {}
        e.preventDefault();
      },
      { passive: false },
    );

    const endSlider = (e: PointerEvent): void => {
      if (this.arSliderPointerId !== e.pointerId) return;
      this.arSliderPointerId = null;
      try {
        slider.releasePointerCapture(e.pointerId);
      } catch (_) {}
      try {
        e.stopPropagation();
      } catch (_) {}
      e.preventDefault();
    };

    slider.addEventListener('pointerup', endSlider, { passive: false });
    slider.addEventListener('pointercancel', endSlider, { passive: false });

    updateSliderVisuals(this.arSliderValue);
    this.applyARZoomFromSlider(this.arSliderValue);
    indicator.style.opacity = '0';
  }

  private teardownAROverlayControls(): void {
    if (this.arSliderIndicatorTimer !== null) {
      try {
        window.clearTimeout(this.arSliderIndicatorTimer);
      } catch (_) {}
    }
    this.arSliderIndicatorTimer = null;

    if (this.arOrientationHintEl?.parentElement) {
      this.arOrientationHintEl.parentElement.removeChild(this.arOrientationHintEl);
    }
    this.arOrientationHintEl = null;
    if (this.arOrientationHandler && typeof window !== 'undefined') {
      window.removeEventListener('resize', this.arOrientationHandler);
      window.removeEventListener(
        'orientationchange',
        this.arOrientationHandler as EventListener,
      );
    }
    this.arOrientationHandler = null;
    this.arInteractionsBlocked = false;

    if (this.arControlOverlayEl?.parentElement) {
      this.arControlOverlayEl.parentElement.removeChild(this.arControlOverlayEl);
    }
    this.arControlOverlayEl = null;
    this.arControlCanvas = null;
    this.arControlCtx = null;
    this.arControlSlider = null;
    this.arSliderPointerId = null;
    this.arPanPointerId = null;
    this.arPanVector = null;
    this.arSliderBaseY = null;
    if (this.arPanRafId !== null) {
      try {
        cancelAnimationFrame(this.arPanRafId);
      } catch (_) {}
    }
    this.arPanRafId = null;
    this.arPanLastTs = null;
  }

  private drawARControlPad(): void {
    const ctx = this.arControlCtx;
    const canvas = this.arControlCanvas;
    if (!ctx || !canvas) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = '#FBE186';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 10);
    ctx.lineTo(w / 2, h - 10);
    ctx.moveTo(10, h / 2);
    ctx.lineTo(w - 10, h / 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 225, 134, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, this.arPanMaxRadius + 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#004494';
    const centerX = w / 2;
    const centerY = h / 2;
    let knobX = centerX;
    let knobY = centerY;
    if (this.arPanVector) {
      knobX = centerX + this.arPanVector.x * this.arPanMaxRadius;
      knobY = centerY + this.arPanVector.y * this.arPanMaxRadius;
    }

    ctx.beginPath();
    ctx.arc(knobX, knobY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FBE186';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private applyARZoomFromSlider(t: number): void {
    if (!this.contentRoot) return;
    if (!Number.isFinite(t)) return;

    const clamped = Math.max(0, Math.min(1, t));
    if (this.arSliderBaseY === null) {
      this.arSliderBaseY = this.contentRoot.position.y;
    }

    const offset =
      this.arSliderYOffsetMin + clamped * (this.arSliderYOffsetMax - this.arSliderYOffsetMin);
    this.contentRoot.position.y = this.arSliderBaseY + offset;
  }

  private enableARPhysicalMovementAmplifier(): void {
    if (this.arPhysicalMovementObserver) return;

    this.arLastXRCameraPos = null;

    this.arPhysicalMovementObserver = this.scene.onBeforeRenderObservable.add(() => {
      if (this.xrMode !== 'ar') return;
      if (!this.xrHelper?.baseExperience?.sessionManager?.session) return;
      if (!this.arPlacementDone) return;

      const xrCam = this.xrHelper?.input?.xrCamera ?? this.xrHelper?.baseExperience?.camera;
      const pos = (xrCam as any)?.globalPosition ?? (xrCam as any)?.position;
      if (!pos) return;

      if (!this.arLastXRCameraPos) {
        this.arLastXRCameraPos = pos.clone();
        return;
      }

      const delta = pos.subtract(this.arLastXRCameraPos);
      this.arLastXRCameraPos.copyFrom(pos);
      delta.y = 0;

      if (delta.length() < this.arPhysicalMovementMinMeters) return;

      const multiplier = this.getARPhysicalMovementMultiplier();
      if (multiplier === 1) return;

      const move = delta.scale(1 - multiplier);
      this.contentRoot.position.addInPlace(move);
      this.cullingManager.translateCullingCenters(move);
    });
  }

  private disableARPhysicalMovementAmplifier(): void {
    if (this.arPhysicalMovementObserver) {
      this.scene.onBeforeRenderObservable.remove(this.arPhysicalMovementObserver);
      this.arPhysicalMovementObserver = null;
    }
    this.arLastXRCameraPos = null;
  }

  private updateARPanVectorFromPointer(e: PointerEvent): void {
    const canvas = this.arControlCanvas;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;

    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxR = Math.max(1, this.arPanMaxRadius);
    const norm = dist > 0 ? Math.min(1, dist / maxR) : 0;
    const scale = dist > 0 ? (norm * maxR) / dist : 0;

    this.arPanVector = { x: (dx * scale) / maxR, y: (dy * scale) / maxR };
    this.drawARControlPad();
  }

  private startARPanLoop(): void {
    if (this.arPanRafId !== null) return;

    const step = (ts: number): void => {
      if (!this.arPanVector) {
        this.arPanRafId = null;
        this.arPanLastTs = null;
        return;
      }

      if (this.arPanLastTs === null) {
        this.arPanLastTs = ts;
      }

      const dt = Math.min(0.05, Math.max(0.001, (ts - this.arPanLastTs) / 1000));
      this.arPanLastTs = ts;

      const speedPx = 160;
      const dx = this.arPanVector.x * speedPx * dt;
      const dy = -this.arPanVector.y * speedPx * dt;
      this.moveContentByScreenDelta(dx, dy);

      this.arPanRafId = requestAnimationFrame(step);
    };

    this.arPanRafId = requestAnimationFrame(step);
  }

  private static computeLonLatBounds(
    data: unknown,
    paddingFactor: number = 0.1,
  ): LonLatBounds | null {
    try {
      const json = data as any;
      const features: any[] = Array.isArray(json?.features)
        ? json.features
        : Array.isArray(json?.data?.features)
          ? json.data.features
          : [];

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

      const walk = (coords: any) => {
        if (!coords) return;
        if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
          pushCoord(coords[0], coords[1]);
          return;
        }
        if (Array.isArray(coords)) {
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
    } catch (_) {
      return null;
    }
  }

  private static computeWorldXZBoundsFromGeoBounds(
    bounds: LonLatBounds,
    lon0: number,
    lat0: number,
    worldOffset: Vector3 | null,
    mode: 'basic' | 'bbox' | 'tiles' = 'basic',
  ): BBox {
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
          ? XRManager.convertWebMercator(lon, lat, lon0, lat0)
          : XRManager.convert(lon, lat, lon0, lat0);
      if (worldOffset) p.addInPlace(worldOffset);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    });

    const pad = mode === 'tiles' ? 0 : 10;
    return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
  }
}
