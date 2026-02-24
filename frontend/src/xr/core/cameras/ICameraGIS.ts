// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { UniversalCamera } from '@babylonjs/core';

export interface ICameraGIS {
  camera: UniversalCamera;
  attach(): void;
  detach(): void;
  update(delta: number): void;
}
