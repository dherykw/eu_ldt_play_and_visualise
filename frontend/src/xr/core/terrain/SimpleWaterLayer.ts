/* eslint-disable */

import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3 } from '@babylonjs/core';

export interface WaterLayerConfig {
  height: number;
  width: number;
  depth: number;
  posX: number;
  posY: number;
  posZ: number;
}

export class SimpleWaterLayer {
  private waterMesh: Mesh | null = null;

  
  public create(scene: Scene, config: WaterLayerConfig): Mesh {
    this.dispose();

    
    this.waterMesh = MeshBuilder.CreateGround(
      'water-layer',
      {
        width: config.width,
        height: config.depth,
        subdivisions: 2,
      },
      scene,
    );

    this.waterMesh.position.x = config.posX;
    this.waterMesh.position.y = config.posY;
    this.waterMesh.position.z = config.posZ;

    const waterMaterial = new StandardMaterial('water-material', scene);
    waterMaterial.diffuseColor = new Color3(0.15, 0.35, 0.55);
    waterMaterial.specularColor = new Color3(0.1, 0.1, 0.1);
    waterMaterial.emissiveColor = new Color3(0.02, 0.05, 0.08);
    waterMaterial.alpha = 0.85;
    waterMaterial.backFaceCulling = false;

    this.waterMesh.material = waterMaterial;
    this.waterMesh.receiveShadows = true;
    this.waterMesh.isPickable = false;

    return this.waterMesh;
  }

  public get mesh(): Mesh | null {
    return this.waterMesh;
  }

  public dispose(): void {
    if (this.waterMesh) {
      this.waterMesh.dispose();
      this.waterMesh = null;
    }
  }
}
