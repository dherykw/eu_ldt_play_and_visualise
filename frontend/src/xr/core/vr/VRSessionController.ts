// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Vector3 } from '@babylonjs/core';
import type { Scene } from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import type InteractionManager from '../interaction/InteractionManager';
import type XRUIPanel from '../ui/XRUIPanel';

type XRMode = 'vr' | 'ar' | 'none';

export default class VRSessionController {
  private readonly scene: Scene;
  private readonly interactionManager: InteractionManager;
  private readonly getXRHelper: () => WebXRDefaultExperience | null;
  private readonly getXRMode: () => XRMode;
  private readonly getUIPanel: () => XRUIPanel | null;

  private lastTeleportTarget: Vector3 | null = null;
  private infoOverlayActive = false;

  constructor(options: {
    scene: Scene;
    interactionManager: InteractionManager;
    getXRHelper: () => WebXRDefaultExperience | null;
    getXRMode: () => XRMode;
    getUIPanel: () => XRUIPanel | null;
  }) {
    this.scene = options.scene;
    this.interactionManager = options.interactionManager;
    this.getXRHelper = options.getXRHelper;
    this.getXRMode = options.getXRMode;
    this.getUIPanel = options.getUIPanel;
  }

  public onXRReady(): void {
    const xrHelper = this.getXRHelper();
    if (!xrHelper || this.getXRMode() !== 'vr') return;

    this.interactionManager.attachXR(xrHelper);

    if (xrHelper.teleportation) {
      xrHelper.teleportation.onTargetMeshPositionUpdatedObservable.add((pickInfo) => {
        if (pickInfo?.pickedPoint) {
          this.lastTeleportTarget = pickInfo.pickedPoint.clone();
        }
      });
    }
  }

  public updateUIPanel(): void {
    if (this.getXRMode() !== 'vr') return;
    const panel = this.getUIPanel();
    if (!panel) return;

    const cam = this.getXRHelper()?.baseExperience?.camera ?? this.scene.activeCamera;
    if (!cam?.position || !cam.getDirection) return;

    const forward = cam.getDirection(Vector3.Forward());

    panel.updateFromCamera(cam.position, forward);
  }

  public teleportToLastTarget(): boolean {
    if (this.getXRMode() !== 'vr') return false;
    const xrHelper = this.getXRHelper();
    if (!xrHelper?.baseExperience?.camera) return false;
    if (!this.lastTeleportTarget) return false;

    const xrCam = xrHelper.baseExperience.camera;
    const currentPos = xrCam.position;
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
}
