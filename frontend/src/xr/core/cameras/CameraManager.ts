// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Scene, Camera } from '@babylonjs/core';
import type { ICameraGIS } from './ICameraGIS';
import CameraGISWalkable from './CameraGISWalkable';
import CameraGISFreeFly from './CameraGISFreeFly';

export type CameraMode = 'walk' | 'fly';

export default class CameraManager {
  private readonly scene: Scene;

  private currentCamera: ICameraGIS;

  constructor(scene: Scene) {
    this.scene = scene;

    this.currentCamera = new CameraGISFreeFly(scene);
    this.currentCamera.attach();

    const active = this.currentCamera.camera as Camera;
    this.scene.activeCamera = active;
  }

  public switch(mode: CameraMode): void {
    this.currentCamera.detach();

    this.currentCamera =
      mode === 'walk' ? new CameraGISWalkable(this.scene) : new CameraGISFreeFly(this.scene);

    this.currentCamera.attach();

    const active = this.currentCamera.camera as Camera;
    this.scene.activeCamera = active;
  }

  public update(delta: number): void {
    this.currentCamera.update(delta);
  }

  public get current(): ICameraGIS {
    return this.currentCamera;
  }
}
