// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import type { Observer, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import type CullingManager from '../performance/CullingManager';

type XRMode = 'vr' | 'ar' | 'none';

type ARPhysicalMovementAmplifierOptions = {
  scene: Scene;
  contentRoot: TransformNode;
  cullingManager: CullingManager;
  getXRHelper: () => WebXRDefaultExperience | null;
  getXRMode: () => XRMode;
  isPlacementDone: () => boolean;
  getMultiplier: () => number;
  minMeters: number;
};

export default class ARPhysicalMovementAmplifier {
  private readonly scene: Scene;
  private readonly contentRoot: TransformNode;
  private readonly cullingManager: CullingManager;
  private readonly getXRHelper: () => WebXRDefaultExperience | null;
  private readonly getXRMode: () => XRMode;
  private readonly isPlacementDone: () => boolean;
  private readonly getMultiplier: () => number;
  private readonly minMeters: number;

  private observer: Observer<Scene> | null = null;
  private lastXRCameraPos: Vector3 | null = null;

  constructor(options: ARPhysicalMovementAmplifierOptions) {
    this.scene = options.scene;
    this.contentRoot = options.contentRoot;
    this.cullingManager = options.cullingManager;
    this.getXRHelper = options.getXRHelper;
    this.getXRMode = options.getXRMode;
    this.isPlacementDone = options.isPlacementDone;
    this.getMultiplier = options.getMultiplier;
    this.minMeters = options.minMeters;
  }

  public enable(): void {
    if (this.observer) return;

    this.lastXRCameraPos = null;

    this.observer = this.scene.onBeforeRenderObservable.add(() => {
      if (this.getXRMode() !== 'ar') return;
      if (!this.getXRHelper()?.baseExperience?.sessionManager?.session) return;
      if (!this.isPlacementDone()) return;

      const xrHelper = this.getXRHelper();
      const xrCam = xrHelper?.input?.xrCamera ?? xrHelper?.baseExperience?.camera;
      const pos = xrCam?.globalPosition ?? xrCam?.position;
      if (!pos) return;

      if (!this.lastXRCameraPos) {
        this.lastXRCameraPos = pos.clone();
        return;
      }

      const delta = pos.subtract(this.lastXRCameraPos);
      this.lastXRCameraPos.copyFrom(pos);
      delta.y = 0;

      if (delta.length() < this.minMeters) return;

      const multiplier = this.getMultiplier();
      if (multiplier === 1) return;

      const move = delta.scale(1 - multiplier);
      this.contentRoot.position.addInPlace(move);
      this.cullingManager.translateCullingCenters(move);
    });
  }

  public disable(): void {
    if (this.observer) {
      this.scene.onBeforeRenderObservable.remove(this.observer);
      this.observer = null;
    }
    this.lastXRCameraPos = null;
  }
}
