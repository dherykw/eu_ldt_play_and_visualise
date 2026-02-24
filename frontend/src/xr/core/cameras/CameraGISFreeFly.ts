// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Scene, UniversalCamera, Vector3, KeyboardEventTypes } from '@babylonjs/core';
import { ICameraGIS } from './ICameraGIS';

export default class CameraGISFreeFly implements ICameraGIS {
  private readonly scene: Scene;

  private readonly cameraInstance: UniversalCamera;

  private forward = false;

  private backward = false;

  private left = false;

  private right = false;

  private up = false;

  private down = false;

  private readonly speed = 100;

  private readonly rotationSpeed = 8000;
  private readonly maxHeight = 150;

  constructor(scene: Scene) {
    this.scene = scene;

    this.cameraInstance = new UniversalCamera('FreeFlyCamera', new Vector3(0, 15, 0), this.scene);

    this.cameraInstance.attachControl(this.scene.getEngine().getRenderingCanvas(), true);
    this.cameraInstance.angularSensibility = this.rotationSpeed;
    this.cameraInstance.minZ = 0.01;
    this.cameraInstance.maxZ = 10000000;

    this.setupKeyboard();
  }

  public attach(): void {
    this.cameraInstance.attachControl(this.scene.getEngine().getRenderingCanvas(), true);
  }

  public detach(): void {
    this.cameraInstance.detachControl();
  }

  public update(delta: number): void {
    const forwardDir = this.cameraInstance.getDirection(Vector3.Forward());
    const rightDir = this.cameraInstance.getDirection(Vector3.Right());

    if (this.forward) {
      this.cameraInstance.position.addInPlace(forwardDir.scale(this.speed * delta));
    }

    if (this.backward) {
      this.cameraInstance.position.subtractInPlace(forwardDir.scale(this.speed * delta));
    }

    if (this.left) {
      this.cameraInstance.position.subtractInPlace(rightDir.scale(this.speed * delta));
    }

    if (this.right) {
      this.cameraInstance.position.addInPlace(rightDir.scale(this.speed * delta));
    }

    if (this.up) {
      this.cameraInstance.position.y += this.speed * delta;
    }

    if (this.down) {
      this.cameraInstance.position.y -= this.speed * delta;
    }

    if (this.cameraInstance.position.y > this.maxHeight) {
      this.cameraInstance.position.y = this.maxHeight;
    }
  }

  private setupKeyboard(): void {
    this.scene.onKeyboardObservable.add((kb) => {
      const key = kb.event.key.toLowerCase();
      const isDown = kb.type === KeyboardEventTypes.KEYDOWN;

      if (key === 'w') this.forward = isDown;
      if (key === 's') this.backward = isDown;
      if (key === 'a') this.left = isDown;
      if (key === 'd') this.right = isDown;
      if (key === 'q') this.up = isDown;
      if (key === 'e') this.down = isDown;
    });
  }

  public get camera(): UniversalCamera {
    return this.cameraInstance;
  }
}
