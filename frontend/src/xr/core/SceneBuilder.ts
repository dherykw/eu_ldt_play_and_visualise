// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import {
  Scene,
  HemisphericLight,
  Vector3,
  StandardMaterial,
  DirectionalLight,
  CubeTexture,
  Texture,
  MeshBuilder,
  Color4,
  Color3,
  Mesh,
  Material,
} from '@babylonjs/core';
import { GISFloor } from './floor/GISFloor';
import skyboxPx from '../../assets/skybox/skybox_px.jpg';
import skyboxPy from '../../assets/skybox/skybox_py.jpg';
import skyboxPz from '../../assets/skybox/skybox_pz.jpg';
import skyboxNx from '../../assets/skybox/skybox_nx.jpg';
import skyboxNy from '../../assets/skybox/skybox_ny.jpg';
import skyboxNz from '../../assets/skybox/skybox_nz.jpg';

export default class SceneBuilder {
  private static floorInstance: GISFloor | null = null;

  public static get floor(): GISFloor | null {
    return SceneBuilder.floorInstance;
  }

  public static readonly shadowGen: null | undefined = null;

  private static hemiLight: HemisphericLight | null = null;
  private static dirLight: DirectionalLight | null = null;
  private static skyboxMesh: Mesh | null = null;
  private static baseClearColor: Color4 | null = null;
  private static baseFogMode: number | null = null;
  private static baseFogDensity: number | null = null;
  private static baseFogColor: Color3 | null = null;
  private static baseHemiIntensity: number | null = null;
  private static baseDirIntensity: number | null = null;
  private static skyboxTextureReady = false;
  private static readonly skyboxReadyCallbacks: Array<() => void> = [];

  public static buildBaseEnvironment(scene: Scene): void {
    SceneBuilder.setupLighting(scene);
    SceneBuilder.createSkybox(scene);
    SceneBuilder.applyFog(scene);

    SceneBuilder.floorInstance = new GISFloor(scene);
  }

  public static onSkyboxReady(callback: () => void): void {
    if (SceneBuilder.skyboxTextureReady) {
      callback();
      return;
    }
    SceneBuilder.skyboxReadyCallbacks.push(callback);
  }

  public static isSkyboxTextureReady(): boolean {
    return SceneBuilder.skyboxTextureReady;
  }

  private static notifySkyboxReady(): void {
    if (SceneBuilder.skyboxTextureReady) return;
    SceneBuilder.skyboxTextureReady = true;
    const callbacks = SceneBuilder.skyboxReadyCallbacks.splice(0);
    callbacks.forEach((cb) => {
      try {
        cb();
      } catch {
        // ignore
      }
    });
  }

  public static applyRenderMode(scene: Scene, mode: 'vr' | 'ar'): void {
    if (mode === 'ar') {
      SceneBuilder.applyARRenderMode(scene);
      return;
    }

    SceneBuilder.applyVRRenderMode(scene);
  }

  private static applyARRenderMode(scene: Scene): void {
    if (SceneBuilder.skyboxMesh) {
      SceneBuilder.skyboxMesh.setEnabled(false);
    }

    scene.fogEnabled = false;
    scene.clearColor = new Color4(0, 0, 0, 0);

    if (SceneBuilder.hemiLight) {
      SceneBuilder.hemiLight.setEnabled(true);
      SceneBuilder.hemiLight.intensity = 0.9;
    }
    if (SceneBuilder.dirLight) {
      SceneBuilder.dirLight.setEnabled(false);
    }
  }

  private static applyVRRenderMode(scene: Scene): void {
    if (SceneBuilder.skyboxMesh) {
      SceneBuilder.skyboxMesh.setEnabled(true);
    }

    if (SceneBuilder.baseClearColor) {
      scene.clearColor = SceneBuilder.baseClearColor.clone();
    }
    if (SceneBuilder.baseFogMode !== null) {
      scene.fogMode = SceneBuilder.baseFogMode;
    }
    if (SceneBuilder.baseFogDensity !== null) {
      scene.fogDensity = SceneBuilder.baseFogDensity;
    }
    if (SceneBuilder.baseFogColor) {
      scene.fogColor = SceneBuilder.baseFogColor.clone();
      scene.fogEnabled = true;
    }

    if (SceneBuilder.hemiLight) {
      SceneBuilder.hemiLight.setEnabled(true);
      if (SceneBuilder.baseHemiIntensity !== null) {
        SceneBuilder.hemiLight.intensity = SceneBuilder.baseHemiIntensity;
      }
    }
    if (SceneBuilder.dirLight) {
      SceneBuilder.dirLight.setEnabled(true);
      if (SceneBuilder.baseDirIntensity !== null) {
        SceneBuilder.dirLight.intensity = SceneBuilder.baseDirIntensity;
      }
    }
  }

  private static setupLighting(scene: Scene): void {
    const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
    hemi.intensity = 0.7;

    SceneBuilder.hemiLight = hemi;
    SceneBuilder.baseHemiIntensity = hemi.intensity;

    const dir = new DirectionalLight('dir', new Vector3(-0.3, -1, -0.3), scene);
    dir.position = new Vector3(50, 120, 50);
    dir.intensity = 0.35;

    SceneBuilder.dirLight = dir;
    SceneBuilder.baseDirIntensity = dir.intensity;
  }

  private static createSkybox(scene: Scene): void {
    const skyboxImages = {
      px: skyboxPx,
      py: skyboxPy,
      pz: skyboxPz,
      nx: skyboxNx,
      ny: skyboxNy,
      nz: skyboxNz,
    };

    const cubeTexture = CubeTexture.CreateFromImages(
      [
        skyboxImages.px,
        skyboxImages.py,
        skyboxImages.pz,
        skyboxImages.nx,
        skyboxImages.ny,
        skyboxImages.nz,
      ],
      scene,
    );

    cubeTexture.coordinatesMode = Texture.SKYBOX_MODE;

    if (cubeTexture.onLoadObservable) {
      cubeTexture.onLoadObservable.add(() => {
        SceneBuilder.notifySkyboxReady();
      });
    }

    const errorObservable = (
      cubeTexture as unknown as { onErrorObservable?: { add: (cb: () => void) => void } }
    ).onErrorObservable;
    if (errorObservable?.add) {
      errorObservable.add(() => {
        SceneBuilder.notifySkyboxReady();
      });
    }

    if (cubeTexture.isReady?.()) {
      SceneBuilder.notifySkyboxReady();
    }

    try {
      (cubeTexture as { isBlocking?: boolean }).isBlocking = false;
    } catch {
      // ignore
    }

    const sky = MeshBuilder.CreateBox('skyBox', { size: 10000 }, scene);

    const skyMaterial = new StandardMaterial('skyMaterial', scene);
    skyMaterial.backFaceCulling = false;
    skyMaterial.disableLighting = true;
    skyMaterial.fogEnabled = false;
    skyMaterial.reflectionTexture = cubeTexture;

    sky.material = skyMaterial;
    sky.infiniteDistance = true;
    sky.receiveShadows = false;
    sky.isPickable = false;

    skyMaterial.forceCompilationAsync(sky).catch(() => {
      // ignore
    });

    try {
      scene.resetCachedMaterial();
      scene.markAllMaterialsAsDirty(Material.TextureDirtyFlag | Material.MiscDirtyFlag);
      scene.getEngine().wipeCaches(true);
    } catch {
      // ignore
    }

    SceneBuilder.skyboxMesh = sky;
  }

  private static applyFog(scene: Scene): void {
    SceneBuilder.baseClearColor ??= scene.clearColor?.clone?.() ?? new Color4(0, 0, 0, 1);

    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.00025;
    const sky = new Color3(0.78, 0.86, 0.92);
    scene.fogColor = sky.clone();
    scene.fogEnabled = true;
    scene.clearColor = new Color4(sky.r, sky.g, sky.b, 1);

    SceneBuilder.baseFogMode = scene.fogMode;
    SceneBuilder.baseFogDensity = scene.fogDensity;
    SceneBuilder.baseFogColor = sky.clone();
  }
}
