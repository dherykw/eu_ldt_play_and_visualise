// src/xr/core/cameras/ICameraGIS.ts

import { UniversalCamera } from '@babylonjs/core';

export interface ICameraGIS {
  camera: UniversalCamera;
  attach(): void;
  detach(): void;
  update(delta: number): void;
}
