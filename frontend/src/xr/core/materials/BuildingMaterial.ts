// src/xr/core/materials/BuildingAOMaterial.ts
import { Color3, StandardMaterial, Texture, Scene } from '@babylonjs/core';

/*eslint-disable*/

export class BuildingAOMaterial {
  public static create(scene: Scene): StandardMaterial {
    const material = new StandardMaterial('buildingAO', scene);

    material.diffuseColor = new Color3(0.62, 0.66, 0.75);
    material.specularColor = Color3.Black();

    const aoTexture = new Texture(
      'assets/textures/vertical-ao.png',
      scene,
      true,
      false,
      Texture.NEAREST_SAMPLINGMODE,
    );

    material.ambientTexture = aoTexture;

    return material;
  }
}
