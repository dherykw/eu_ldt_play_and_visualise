/* eslint-disable */

import { Scene, Camera } from '@babylonjs/core';
import type { ICameraGIS } from './ICameraGIS';
import CameraGISWalkable from './CameraGISWalkable';
import CameraGISFreeFly from './CameraGISFreeFly';

export type CameraMode = 'walk' | 'fly';

export default class CameraManager {
  private scene: Scene;

  private currentCamera: ICameraGIS;

  constructor(scene: Scene) {
    this.scene = scene;

    // Default to free-fly for faster navigation in large scenes.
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
