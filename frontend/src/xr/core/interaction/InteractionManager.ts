/* eslint-disable */

import { Scene, Mesh, AbstractMesh, MeshBuilder } from '@babylonjs/core';

import { AdvancedDynamicTexture, TextBlock } from '@babylonjs/gui';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';

import GestureInputSurface from './gestures/GestureInputSurface';
import TapPanPinchRecognizer from './gestures/GestureRecognizer';

interface InteractionMetadata {
  isInteractive?: boolean;
  label?: string;
  featureProperties?: GeoJSON.GeoJsonProperties;
}

export default class InteractionManager {
  private scene: Scene;

  // --------------------------------------------------
  // AR Screen Gestures (Tap / Pan / Pinch)
  // --------------------------------------------------
  private arSurface: GestureInputSurface | null = null;
  private arRecognizer: TapPanPinchRecognizer | null = null;

  private hoverMesh: Mesh | null = null;

  private labelPlane: Mesh | null = null;
  private labelTexture: AdvancedDynamicTexture | null = null;
  private labelText: TextBlock | null = null;
  private labelsEnabled = false;

  public onSelect: ((mesh: Mesh) => void) | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  // --------------------------------------------------
  // Public API
  // --------------------------------------------------

  /**
   * Non-XR helper: pick an interactive mesh from a screen point.
   *
   * Important: Babylon's picking expects coordinates in render-space pixels, while DOM mouse events
   * provide CSS pixels. We convert using the canvas' bounding rect and engine render size.
   * Returns the registered interactive mesh (or its interactive parent), otherwise null.
   */
  public raycastFromScreenPoint(
    x: number,
    y: number,
    options?: { useViewport?: boolean },
  ): Mesh | null {
    const engine = this.scene.getEngine();
    const canvas = engine.getRenderingCanvas();

    // Fallback: if we can't resolve the canvas, treat input as render pixels.
    let px = x;
    let py = y;

    const useViewport = options?.useViewport === true;

    if (useViewport && typeof window !== 'undefined') {
      const viewportWidth = window.innerWidth || (canvas?.getBoundingClientRect().width ?? 0);
      const viewportHeight = window.innerHeight || (canvas?.getBoundingClientRect().height ?? 0);
      const scaleX = viewportWidth > 0 ? engine.getRenderWidth() / viewportWidth : 1;
      const scaleY = viewportHeight > 0 ? engine.getRenderHeight() / viewportHeight : 1;
      px = x * scaleX;
      py = y * scaleY;
    } else if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? engine.getRenderWidth() / rect.width : 1;
      const scaleY = rect.height > 0 ? engine.getRenderHeight() / rect.height : 1;
      px = x * scaleX;
      py = y * scaleY;
    }

    // Prefer multiPick so the ground/overlay doesn't block interactive meshes behind it.
    const picks = this.scene.multiPick(px, py, (m) => !!m && m.isPickable) ?? [];
    for (let i = 0; i < picks.length; i += 1) {
      const pickedMesh = (picks[i]?.pickedMesh as AbstractMesh | null) ?? null;
      const interactive = this.resolveInteractiveMesh(pickedMesh);
      if (interactive) return interactive;
    }

    const pickInfo = this.scene.pick(px, py, (m) => !!m && m.isPickable);
    const picked = (pickInfo?.pickedMesh as AbstractMesh | null) ?? null;
    return this.resolveInteractiveMesh(picked);
  }

  public registerMesh(
    mesh: Mesh,
    label?: string,
    featureProperties?: GeoJSON.GeoJsonProperties,
  ): void {
    const metadata: InteractionMetadata = mesh.metadata ?? {};
    metadata.isInteractive = true;
    if (label) metadata.label = label;
    if (featureProperties) metadata.featureProperties = featureProperties;

    mesh.metadata = metadata;
    mesh.isPickable = true;
    mesh.refreshBoundingInfo();
  }

  /**
   * Apply the same highlight + label effect as XR hover when selected via mouse click.
   * This is called from non-XR (desktop) click handling.
   */
  public selectAndHighlightMesh(mesh: Mesh): void {
    this.clearHover();

    this.hoverMesh = mesh;
    this.applyHighlight(mesh);
    this.updateLabel(mesh);
  }

  /**
   * Clear any active selection/highlight.
   */
  public clearSelection(): void {
    this.clearHover();
    this.hideLabel();
  }

  public attachXR(xr: WebXRDefaultExperience): void {
    const selection = xr.pointerSelection;
    if (!selection) return;

    // XR hover (polling per frame, all pointers)
    this.scene.onBeforeRenderObservable.add(() => {
      const hovered = this.getXRHoverMesh(selection);
      this.processHover(hovered);
    });

    // XR click (trigger)
    xr.input.onControllerAddedObservable.add((controller) => {
      controller.onMotionControllerInitObservable.add((motion) => {
        const trigger = motion.getComponent('xr-standard-trigger');
        if (!trigger) return;

        trigger.onButtonStateChangedObservable.add(() => {
          if (trigger.changes.pressed && trigger.pressed) {
            const hovered = this.getXRHoverMesh(selection);
            if (hovered && this.onSelect) {
              this.onSelect(hovered);
            }
          }
        });
      });
    });
  }

  // --------------------------------------------------
  // XR hover resolution
  // --------------------------------------------------

  private getXRHoverMesh(selection: any): Mesh | null {
    const controllers = selection._controllers;
    if (!controllers) return null;

    for (const pointerId of Object.keys(controllers)) {
      const mesh = selection.getMeshUnderPointer(pointerId);
      if (mesh) {
        return mesh as Mesh;
      }
    }

    return null;
  }

  // --------------------------------------------------
  // Hover processing
  // --------------------------------------------------

  private processHover(mesh: Mesh | null): void {
    const interactive = this.resolveInteractiveMesh(mesh);

    if (interactive === this.hoverMesh) {
      if (interactive) this.updateLabel(interactive);
      return;
    }

    this.clearHover();

    if (interactive) {
      this.hoverMesh = interactive;
      this.applyHighlight(interactive);
      this.updateLabel(interactive);
    } else {
      this.hideLabel();
    }
  }

  private resolveInteractiveMesh(mesh: AbstractMesh | null): Mesh | null {
    let current = mesh;

    while (current) {
      if ((current.metadata as InteractionMetadata)?.isInteractive) {
        return current as Mesh;
      }
      current = current.parent as AbstractMesh | null;
    }

    return null;
  }

  // --------------------------------------------------
  // Highlight (XR-safe)
  // --------------------------------------------------

  private applyHighlight(mesh: Mesh): void {
    mesh.renderOverlay = true;
    mesh.overlayAlpha = 0.6;
    mesh.overlayColor.set(1, 0.9, 0.4);
  }

  private clearHover(): void {
    if (!this.hoverMesh) return;

    this.hoverMesh.renderOverlay = false;
    this.hoverMesh = null;
  }

  // --------------------------------------------------
  // 3D Label
  // --------------------------------------------------

  private ensureLabel(): void {
    if (this.labelPlane) return;

    this.labelPlane = MeshBuilder.CreatePlane('interaction-label', { size: 10 }, this.scene);

    this.labelPlane.billboardMode = Mesh.BILLBOARDMODE_ALL;
    this.labelPlane.isPickable = false;

    this.labelTexture = AdvancedDynamicTexture.CreateForMesh(this.labelPlane, 512, 256);

    this.labelText = new TextBlock('labelText', '');
    this.labelText.color = '#ffffff';
    this.labelText.fontSize = 64;
    this.labelText.textWrapping = true;

    this.labelTexture.addControl(this.labelText);
    this.labelPlane.setEnabled(false);
  }

  private updateLabel(mesh: Mesh): void {
    if (!this.labelsEnabled) {
      this.hideLabel();
      return;
    }
    const metadata = mesh.metadata as InteractionMetadata | undefined;
    const text = metadata?.label ?? mesh.name ?? '';

    if (!text) {
      this.hideLabel();
      return;
    }

    this.ensureLabel();

    if (!this.labelPlane || !this.labelText) return;

    this.labelText.text = text;

    const info = mesh.getBoundingInfo();
    const center = info.boundingBox.centerWorld;
    const max = info.boundingBox.maximumWorld;

    const offset = Math.max(2, (max.y - center.y) * 0.4);
    this.labelPlane.position.set(center.x, max.y + offset, center.z);

    this.labelPlane.setEnabled(true);
  }

  private hideLabel(): void {
    if (this.labelPlane) {
      this.labelPlane.setEnabled(false);
    }
  }

  // --------------------------------------------------
  // AR Screen Gestures API (used by XRManager)
  // --------------------------------------------------

  public attachARScreenGestures(params: {
    surface: HTMLElement;
    extraSurfaces?: HTMLElement[];
    coordinateSpaceEl?: HTMLElement | null;
    includeWindow?: boolean;

    // gating
    isARActive: () => boolean;
    isPlacementDone: () => boolean;
    ensurePlacement: () => void;

    // actions
    onTap: (localX: number, localY: number) => void;
    onPanDelta: (dx: number, dy: number, localX: number, localY: number) => void;
    onPinchDelta: (delta: number) => void;

    // optional markers
    onShowPanMarker?: (localX: number, localY: number) => void;
    onHidePanMarker?: () => void;

    // tuning
    tapMaxMovePx?: number;
    tapMaxMs?: number;
    panStartThresholdPx?: number;
    panMinMovePx?: number;
    pinchMinDeltaPx?: number;
  }): void {
    this.detachARScreenGestures();

    this.arRecognizer = new TapPanPinchRecognizer(
      {
        onTap: (x, y) => {
          if (!params.isARActive()) return;
          if (!params.isPlacementDone()) return;
          params.onTap(x, y);
        },

        onPanStart: (x, y) => {
          params.onShowPanMarker?.(x, y);
        },

        onPanMove: (dx, dy, x, y) => {
          if (!params.isARActive()) return;
          if (!params.isPlacementDone()) return;
          params.onShowPanMarker?.(x, y);
          params.onPanDelta(dx, dy, x, y);
        },

        onPanEnd: () => {
          params.onHidePanMarker?.();
        },

        onPinchStart: () => {
          // no-op
        },

        onPinchDelta: (delta) => {
          if (!params.isARActive()) return;
          if (!params.isPlacementDone()) return;
          params.onPinchDelta(delta);
        },

        onPinchEnd: () => {
          // no-op
        },

        onCancel: () => {
          params.onHidePanMarker?.();
        },
      },
      {
        tapMaxMovePx: params.tapMaxMovePx ?? 10,
        tapMaxMs: params.tapMaxMs ?? 300,
        panStartThresholdPx: params.panStartThresholdPx ?? 0,
        panMinMovePx: params.panMinMovePx ?? 0,
        pinchMinDeltaPx: params.pinchMinDeltaPx ?? 0.5,
      },
    );

    this.arSurface = new GestureInputSurface(
      params.surface,
      (ev) => {
        if (!params.isARActive()) return;

        if (ev.phase === 'down') {
          params.ensurePlacement();
        }

        this.arRecognizer?.handle(ev);
      },
      {
        applyHardening: true,
        windowSafetyNet: true,
        consumeEvents: true,
        extraElements: params.extraSurfaces ?? [],
        coordinateSpaceEl: params.coordinateSpaceEl ?? params.surface,
        includeWindow: params.includeWindow ?? false,
      },
    );

    this.arSurface.attach();
  }

  public detachARScreenGestures(): void {
    if (this.arSurface) {
      this.arSurface.dispose();
      this.arSurface = null;
    }
    if (this.arRecognizer) {
      this.arRecognizer.reset();
      this.arRecognizer = null;
    }
  }
}
