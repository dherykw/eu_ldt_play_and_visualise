// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import {
  MeshBuilder,
  Mesh,
  StandardMaterial,
  Color3,
  Scene,
  FresnelParameters,
} from '@babylonjs/core';

export type FloorMode = 'basic' | 'bbox' | 'tiles';

export class GISFloor {
  private readonly scene: Scene;
  private meshRef: Mesh | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  public createBasicFloor(): Mesh {
    this.dispose();

    this.meshRef = MeshBuilder.CreateGround(
      'gis-floor',
      {
        width: 5000,
        height: 5000,
      },
      this.scene,
    );

    const material = new StandardMaterial('floor-material', this.scene);
    material.specularColor = new Color3(0, 0, 0);
    material.diffuseColor = new Color3(0.32, 0.38, 0.47);
    material.emissiveColor = new Color3(0.03, 0.04, 0.05);

    this.meshRef.material = this.createFloorMaterial();
    this.meshRef.receiveShadows = true;
    this.meshRef.position.y = -0.1;
    this.meshRef.isPickable = false;

    return this.meshRef;
  }

  public createBBoxFloor(minX: number, maxX: number, minZ: number, maxZ: number): Mesh {
    this.dispose();

    const width = Math.abs(maxX - minX) + 20;
    const height = Math.abs(maxZ - minZ) + 20;

    this.meshRef = MeshBuilder.CreateGround(
      'gis-floor-bbox',
      {
        width,
        height,
      },
      this.scene,
    );

    this.meshRef.position.x = (minX + maxX) / 2;
    this.meshRef.position.z = (minZ + maxZ) / 2;

    this.meshRef.material = this.createFloorMaterial();
    this.meshRef.receiveShadows = true;
    this.meshRef.position.y = -0.1;
    this.meshRef.isPickable = false;

    return this.meshRef;
  }

  public createTilesFloor(): Mesh {
    this.dispose();

    this.meshRef = MeshBuilder.CreateGround(
      'gis-floor-tiles',
      {
        width: 3000,
        height: 3000,
      },
      this.scene,
    );

    this.meshRef.material = this.createFloorMaterial();
    this.meshRef.receiveShadows = true;
    this.meshRef.position.y = -0.1;
    this.meshRef.isPickable = false;

    return this.meshRef;
  }

  private createFloorMaterial(): StandardMaterial {
    const material = new StandardMaterial('floor-material', this.scene);
    material.specularColor = new Color3(0, 0, 0);
    material.diffuseColor = new Color3(0.18, 0.22, 0.27);
    material.emissiveColor = new Color3(0.02, 0.025, 0.03);

    material.emissiveFresnelParameters = new FresnelParameters({
      isEnabled: true,
      leftColor: new Color3(0.18, 0.22, 0.27),
      rightColor: new Color3(0.26, 0.3, 0.36),
      bias: 0.3,
      power: 2.2,
    });

    return material;
  }

  public get mesh(): Mesh | null {
    return this.meshRef;
  }

  public dispose(): void {
    if (this.meshRef) {
      this.meshRef.dispose();
      this.meshRef = null;
    }
  }
}
