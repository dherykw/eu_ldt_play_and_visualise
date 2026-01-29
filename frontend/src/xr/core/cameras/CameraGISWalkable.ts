// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Scene, Vector3, KeyboardEventTypes, UniversalCamera } from '@babylonjs/core';
import { ICameraGIS } from './ICameraGIS';

export default class CameraGISWalkable implements ICameraGIS {
  private readonly scene: Scene;

  private readonly cameraInstance: UniversalCamera;

  private moveForward = false;

  private moveBackward = false;

  private moveLeft = false;

  private moveRight = false;

  private readonly speed = 12;

  private readonly height = 1.7;

  constructor(scene: Scene) {
    this.scene = scene;
    this.cameraInstance = new UniversalCamera(
      'WalkableCamera',
      new Vector3(0, this.height, 0),
      this.scene,
    );

    this.cameraInstance.attachControl(this.scene.getEngine().getRenderingCanvas(), true);
    this.cameraInstance.angularSensibility = 8000;
    this.cameraInstance.position.y = this.height;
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
    const forward = this.cameraInstance.getDirection(Vector3.Forward());
    const right = this.cameraInstance.getDirection(Vector3.Right());

    forward.y = 0;
    right.y = 0;

    forward.normalize();
    right.normalize();

    if (this.moveForward) {
      this.cameraInstance.position.addInPlace(forward.scale(this.speed * delta));
    }

    if (this.moveBackward) {
      this.cameraInstance.position.subtractInPlace(forward.scale(this.speed * delta));
    }

    if (this.moveLeft) {
      this.cameraInstance.position.subtractInPlace(right.scale(this.speed * delta));
    }

    if (this.moveRight) {
      this.cameraInstance.position.addInPlace(right.scale(this.speed * delta));
    }

    this.cameraInstance.position.y = this.height;
  }

  private setupKeyboard(): void {
    this.scene.onKeyboardObservable.add((kb) => {
      const key = kb.event.key.toLowerCase();
      const isDown = kb.type === KeyboardEventTypes.KEYDOWN;

      if (key === 'w') this.moveForward = isDown;
      if (key === 's') this.moveBackward = isDown;
      if (key === 'a') this.moveLeft = isDown;
      if (key === 'd') this.moveRight = isDown;
    });
  }

  public get camera(): UniversalCamera {
    return this.cameraInstance;
  }
}
