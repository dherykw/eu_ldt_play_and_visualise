import { Quaternion, Vector3 } from '@babylonjs/core';
import type { Mesh, Scene, TransformNode } from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import type { IWebXRDomOverlayOptions } from '@babylonjs/core/XR/features/WebXRDOMOverlay';
import { WebXRFeatureName } from '@babylonjs/core/XR/webXRFeaturesManager';
import SceneBuilder from '../SceneBuilder';
import ARPhysicalMovementAmplifier from './ARPhysicalMovementAmplifier';
import AROverlayControls from './AROverlayControls';
import type CullingManager from '../performance/CullingManager';
import type InteractionManager from '../interaction/InteractionManager';

type XRMode = 'vr' | 'ar' | 'none';

export default class ARSessionController {
  private readonly scene: Scene;
  private readonly contentRoot: TransformNode;
  private readonly interactionManager: InteractionManager;
  private readonly cullingManager: CullingManager;
  private readonly getXRHelper: () => WebXRDefaultExperience | null;
  private readonly getXRMode: () => XRMode;
  private readonly pickInteractiveMeshFromScreenPoint: (
    x: number,
    y: number,
    options?: { useViewport?: boolean },
  ) => Mesh | null;
  private readonly selectMesh: (mesh: Mesh) => void;

  private arPlacementDone = false;
  private arContentOffset: Vector3 = Vector3.Zero();
  private arCurrentScale: number | null = null;
  private arInitialScale = 0.25;
  private arPlacementYOffset = -0.8;
  private arPanLimitX = 10;
  private arPanLimitZ = 10;
  private arMinScale = 0.001;
  private arMaxScale = 1;
  private arTapThreshold = 10;

  private arPanVector: { x: number; y: number } | null = null;
  private arPanRafId: number | null = null;
  private arPanLastTs: number | null = null;
  private arSliderValue = 0.5;
  private arInteractionsBlocked = false;
  private arSliderBaseY: number | null = null;
  private arSliderYOffsetMin = -15;
  private arSliderYOffsetMax = 0;
  private arPhysicalMovementMultiplier = 50;
  private arPhysicalMovementMinMeters = 0.01;
  private arPhysicalMovementAmplifier: ARPhysicalMovementAmplifier | null = null;

  private arDomOverlayElement: HTMLElement | null = null;
  private arOverlayControls: AROverlayControls | null = null;

  constructor(options: {
    scene: Scene;
    contentRoot: TransformNode;
    interactionManager: InteractionManager;
    cullingManager: CullingManager;
    getXRHelper: () => WebXRDefaultExperience | null;
    getXRMode: () => XRMode;
    pickInteractiveMeshFromScreenPoint: (
      x: number,
      y: number,
      options?: { useViewport?: boolean },
    ) => Mesh | null;
    selectMesh: (mesh: Mesh) => void;
  }) {
    this.scene = options.scene;
    this.contentRoot = options.contentRoot;
    this.interactionManager = options.interactionManager;
    this.cullingManager = options.cullingManager;
    this.getXRHelper = options.getXRHelper;
    this.getXRMode = options.getXRMode;
    this.pickInteractiveMeshFromScreenPoint = options.pickInteractiveMeshFromScreenPoint;
    this.selectMesh = options.selectMesh;
  }

  public setDomOverlayElement(element: HTMLElement | null): void {
    this.arDomOverlayElement = element;
  }

  public setupSession(): void {
    this.arPlacementDone = false;
    this.arContentOffset = Vector3.Zero();

    try {
      this.contentRoot.setEnabled(true);
      this.arCurrentScale = this.arCurrentScale ?? this.arInitialScale;
      this.contentRoot.scaling.setAll(this.arCurrentScale);
    } catch {
      // ignore
    }

    this.enableARDomOverlay();
    this.setARDomOverlayPointerEvents(true);
    this.attachARPointerHandlers();
    this.placeContentInFrontOfCamera();
    this.ensureAROverlayControls();
    this.enableARPhysicalMovementAmplifier();
  }

  public teardownSession(): void {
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
    } catch {
      // ignore
    }

    SceneBuilder.applyRenderMode(this.scene, 'vr');
  }

  private getARCurrentScale(): number {
    if (this.arCurrentScale === null || !Number.isFinite(this.arCurrentScale)) {
      return this.arInitialScale;
    }
    return this.arCurrentScale;
  }

  private getARScaleRatio(): number {
    const base =
      Number.isFinite(this.arInitialScale) && this.arInitialScale > 0 ? this.arInitialScale : 1;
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

  private getARPhysicalMovementMinMeters(): number {
    const base = Math.max(0.002, this.arPhysicalMovementMinMeters);
    const ratio = this.getARScaleRatio();
    return Math.max(0.002, base * ratio);
  }

  private clampARContentOffset(): { clampedX: boolean; clampedZ: boolean } | null {
    if (!this.contentRoot) return null;
    if (!this.arContentOffset) return null;

    const basePosition = this.contentRoot.position.subtract(this.arContentOffset);
    const nextOffset = this.arContentOffset.clone();
    const clampedX = nextOffset.x < -this.arPanLimitX || nextOffset.x > this.arPanLimitX;
    const clampedZ = nextOffset.z < -this.arPanLimitZ || nextOffset.z > this.arPanLimitZ;
    nextOffset.x = Math.max(-this.arPanLimitX, Math.min(this.arPanLimitX, nextOffset.x));
    nextOffset.z = Math.max(-this.arPanLimitZ, Math.min(this.arPanLimitZ, nextOffset.z));

    this.arContentOffset.copyFrom(nextOffset);
    this.contentRoot.position.copyFrom(basePosition.add(this.arContentOffset));
    return { clampedX, clampedZ };
  }

  private placeContentInFrontOfCamera(distance?: number): void {
    const xrHelper = this.getXRHelper();
    const xrCamera = xrHelper?.baseExperience?.camera;
    const cam = xrCamera ?? this.scene.activeCamera;
    if (!cam || !this.contentRoot) {
      return;
    }

    let resolvedDistance = distance;
    if (!Number.isFinite(resolvedDistance)) {
      try {
        const { min, max } = this.contentRoot.getHierarchyBoundingVectors(true);
        const sizeX = Math.max(0, max.x - min.x);
        const sizeZ = Math.max(0, max.z - min.z);
        const diag = Math.sqrt(sizeX * sizeX + sizeZ * sizeZ);
        resolvedDistance = Math.max(1.4, diag * 0.35);
      } catch {
        resolvedDistance = 1.8;
      }
    }

    resolvedDistance =
      typeof resolvedDistance === 'number' && !isNaN(resolvedDistance) ? resolvedDistance : 1.8;

    const target = xrCamera?.getFrontPosition
      ? xrCamera.getFrontPosition(resolvedDistance)
      : cam.position.add(cam.getDirection(Vector3.Forward()).normalize().scale(resolvedDistance));

    target.y = cam.position.y + this.arPlacementYOffset;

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
      this.arCurrentScale ??= this.arInitialScale;
      this.contentRoot.scaling.setAll(this.arCurrentScale);
      this.updateARPanningBounds();
    } catch {
      // ignore
    }
  }

  private resetARPlacement(): void {
    if (!this.contentRoot) return;

    this.arCurrentScale = this.arInitialScale;
    this.arContentOffset = Vector3.Zero();
    this.arSliderValue = 0.5;
    this.arSliderBaseY = null;
    this.arPanVector = null;

    this.placeContentInFrontOfCamera();
    this.applyARZoomFromSlider(this.arSliderValue);
    this.arOverlayControls?.setSliderValue(this.arSliderValue);
  }

  private updateARPanningBounds(): void {
    if (!this.contentRoot) return;

    const { min, max } = this.contentRoot.getHierarchyBoundingVectors(true);
    const sizeX = Math.max(1e-3, max.x - min.x);
    const sizeZ = Math.max(1e-3, max.z - min.z);

    const limitX = Math.max(1, sizeX * 0.35);
    const limitZ = Math.max(1, sizeZ * 0.35);

    this.arPanLimitX = limitX;
    this.arPanLimitZ = limitZ;
    const clamped = this.clampARContentOffset();
    this.arOverlayControls?.setPanLimitActive(Boolean(clamped?.clampedX ?? clamped?.clampedZ));
  }

  private moveContentByScreenDelta(dx: number, dy: number): void {
    if (!this.contentRoot) return;

    const xrHelper = this.getXRHelper();
    const xrCamera = xrHelper?.baseExperience?.camera;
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

    const clampedX = nextOffset.x < -this.arPanLimitX || nextOffset.x > this.arPanLimitX;
    const clampedZ = nextOffset.z < -this.arPanLimitZ || nextOffset.z > this.arPanLimitZ;
    nextOffset.x = Math.max(-this.arPanLimitX, Math.min(this.arPanLimitX, nextOffset.x));
    nextOffset.z = Math.max(-this.arPanLimitZ, Math.min(this.arPanLimitZ, nextOffset.z));

    this.arContentOffset = nextOffset;
    this.contentRoot.position.copyFrom(basePosition.add(this.arContentOffset));
    this.arOverlayControls?.setPanLimitActive(Boolean(clampedX || clampedZ));
  }

  private enableARDomOverlay(): void {
    const xrHelper = this.getXRHelper();
    if (!xrHelper) return;

    const canvas = this.scene.getEngine().getRenderingCanvas();
    const element = this.arDomOverlayElement ?? canvas;
    if (!element) return;

    try {
      const featuresManager = xrHelper.baseExperience.featuresManager;
      const options: IWebXRDomOverlayOptions = {
        element,
        supressXRSelectEvents: false,
      };
      featuresManager.enableFeature(WebXRFeatureName.DOM_OVERLAY, 'latest', options);
    } catch {
      // ignore
    }
  }

  private setARDomOverlayPointerEvents(enabled: boolean): void {
    const el = this.arDomOverlayElement;
    if (!el) return;
    el.style.pointerEvents = enabled ? 'auto' : 'none';
  }

  private attachARPointerHandlers(): void {
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (!canvas) return;

    const targetEl = this.arDomOverlayElement ?? canvas;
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
        this.getXRMode() === 'ar' &&
        !!this.getXRHelper()?.baseExperience?.sessionManager?.session &&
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
      const scaleRatio = Number.isFinite(prevScale) && prevScale > 0 ? next / prevScale : 1;
      if (Number.isFinite(scaleRatio) && scaleRatio > 0) {
        this.arContentOffset.scaleInPlace(scaleRatio);
        this.contentRoot.position.copyFrom(basePosition.add(this.arContentOffset));
      }
      this.contentRoot.scaling.setAll(this.arCurrentScale);
      this.updateARPanningBounds();
    } catch {
      // ignore
    }
  }

  private performARRaycast(screenX: number, screenY: number): void {
    const engine = this.scene.getEngine();
    const canvas = engine.getRenderingCanvas();

    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const clientX = rect.left + screenX;
    const clientY = rect.top + screenY;

    const mesh = this.pickInteractiveMeshFromScreenPoint(clientX, clientY, { useViewport: true });

    if (mesh) {
      this.selectMesh(mesh);
    }
  }

  private ensureAROverlayControls(): void {
    if (typeof document === 'undefined') return;
    if (this.arOverlayControls) return;

    const container = this.arDomOverlayElement ?? document.body ?? document.documentElement;
    if (!container) return;

    this.arOverlayControls = new AROverlayControls({
      container,
      sliderValue: this.arSliderValue,
      onSliderChange: (value) => {
        this.arSliderValue = value;
        this.applyARZoomFromSlider(value);
      },
      onReset: () => {
        this.resetARPlacement();
      },
      onPanVectorChange: (vector) => {
        this.arPanVector = vector;
        if (vector) {
          this.startARPanLoop();
        }
      },
      onInteractionsBlockedChange: (blocked) => {
        this.arInteractionsBlocked = blocked;
      },
    });
    this.arOverlayControls.attach();
    this.arOverlayControls.setSliderValue(this.arSliderValue);
    this.applyARZoomFromSlider(this.arSliderValue);
  }

  private teardownAROverlayControls(): void {
    this.arOverlayControls?.dispose();
    this.arOverlayControls = null;
    this.arPanVector = null;
    this.arInteractionsBlocked = false;
    this.arSliderBaseY = null;
    if (this.arPanRafId !== null) {
      try {
        cancelAnimationFrame(this.arPanRafId);
      } catch {
        // ignore
      }
    }
    this.arPanRafId = null;
    this.arPanLastTs = null;
  }

  private applyARZoomFromSlider(t: number): void {
    if (!this.contentRoot) return;
    if (!Number.isFinite(t)) return;

    const clamped = Math.max(0, Math.min(1, t));
    this.arSliderBaseY ??= this.contentRoot.position.y;

    const baseRange = this.arSliderYOffsetMax - this.arSliderYOffsetMin;
    const range = baseRange * this.getARScaleRatio();
    const offset = -range + clamped * range;
    this.contentRoot.position.y = this.arSliderBaseY + offset;
  }

  private enableARPhysicalMovementAmplifier(): void {
    this.arPhysicalMovementAmplifier ??= new ARPhysicalMovementAmplifier({
      scene: this.scene,
      contentRoot: this.contentRoot,
      cullingManager: this.cullingManager,
      getXRHelper: this.getXRHelper,
      getXRMode: this.getXRMode,
      isPlacementDone: () => this.arPlacementDone,
      getMultiplier: () => this.getARPhysicalMovementMultiplier(),
      getMinMeters: () => this.getARPhysicalMovementMinMeters(),
    });

    this.arPhysicalMovementAmplifier.enable();
  }

  private disableARPhysicalMovementAmplifier(): void {
    this.arPhysicalMovementAmplifier?.disable();
  }

  private startARPanLoop(): void {
    if (this.arPanRafId !== null) return;

    const step = (ts: number): void => {
      if (!this.arPanVector) {
        this.arPanRafId = null;
        this.arPanLastTs = null;
        return;
      }

      this.arPanLastTs ??= ts;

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
}
