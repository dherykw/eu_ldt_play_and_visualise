// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../setup-babylon-mocks';
import {
  Scene,
  HemisphericLight,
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
import SceneBuilder from '../../../../src/xr/core/SceneBuilder';
import { GISFloor } from '../../../../src/xr/core/floor/GISFloor';

jest.mock('../../../../src/xr/core/floor/GISFloor');

jest.mock('../../../../src/assets/skybox/skybox_px.jpg', () => 'skybox_px.jpg', { virtual: true });
jest.mock('../../../../src/assets/skybox/skybox_py.jpg', () => 'skybox_py.jpg', { virtual: true });
jest.mock('../../../../src/assets/skybox/skybox_pz.jpg', () => 'skybox_pz.jpg', { virtual: true });
jest.mock('../../../../src/assets/skybox/skybox_nx.jpg', () => 'skybox_nx.jpg', { virtual: true });
jest.mock('../../../../src/assets/skybox/skybox_ny.jpg', () => 'skybox_ny.jpg', { virtual: true });
jest.mock('../../../../src/assets/skybox/skybox_nz.jpg', () => 'skybox_nz.jpg', { virtual: true });

interface MockScene {
  fogMode: number;
  fogDensity: number;
  fogColor: Color3;
  fogEnabled: boolean;
  clearColor: Color4;
  resetCachedMaterial: jest.Mock;
  markAllMaterialsAsDirty: jest.Mock;
  getEngine: jest.Mock;
}

interface MockLight {
  intensity: number;
  setEnabled: jest.Mock;
}

interface MockMesh {
  setEnabled: jest.Mock;
  material: StandardMaterial | null;
  infiniteDistance: boolean;
  receiveShadows: boolean;
  isPickable: boolean;
}

interface MockCubeTexture {
  coordinatesMode: number;
  onLoadObservable: { add: jest.Mock };
  onErrorObservable: { add: jest.Mock };
  isReady: jest.Mock;
  isBlocking: boolean;
}

interface MockMaterial {
  backFaceCulling: boolean;
  disableLighting: boolean;
  fogEnabled: boolean;
  reflectionTexture: MockCubeTexture | null;
  forceCompilationAsync: jest.Mock;
}

describe('SceneBuilder', () => {
  let mockScene: MockScene;
  let mockHemiLight: MockLight;
  let mockDirLight: MockLight;
  let mockSkyboxMesh: MockMesh;
  let mockCubeTexture: MockCubeTexture;
  let mockSkyMaterial: MockMaterial;
  let mockEngine: { wipeCaches: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();

    mockEngine = {
      wipeCaches: jest.fn(),
    };

    mockScene = {
      fogMode: 0,
      fogDensity: 0,
      fogColor: { r: 0, g: 0, b: 0 },
      fogEnabled: false,
      clearColor: { r: 0, g: 0, b: 0, a: 1 },
      resetCachedMaterial: jest.fn(),
      markAllMaterialsAsDirty: jest.fn(),
      getEngine: jest.fn(() => mockEngine),
    } as unknown as MockScene;

    mockHemiLight = {
      intensity: 0,
      setEnabled: jest.fn(),
    };

    mockDirLight = {
      intensity: 0,
      setEnabled: jest.fn(),
    };

    mockSkyboxMesh = {
      setEnabled: jest.fn(),
      material: null,
      infiniteDistance: false,
      receiveShadows: false,
      isPickable: true,
    };

    mockCubeTexture = {
      coordinatesMode: 0,
      onLoadObservable: { add: jest.fn() },
      onErrorObservable: { add: jest.fn() },
      isReady: jest.fn(() => false),
      isBlocking: false,
    };

    mockSkyMaterial = {
      backFaceCulling: true,
      disableLighting: false,
      fogEnabled: true,
      reflectionTexture: null,
      forceCompilationAsync: jest.fn(() => Promise.resolve()),
    };

    (HemisphericLight as unknown as jest.Mock).mockImplementation(() => mockHemiLight);
    (DirectionalLight as unknown as jest.Mock).mockImplementation(() => mockDirLight);
    (MeshBuilder.CreateBox as jest.Mock).mockReturnValue(mockSkyboxMesh);
    (CubeTexture.CreateFromImages as jest.Mock).mockReturnValue(mockCubeTexture);
    (StandardMaterial as unknown as jest.Mock).mockImplementation(() => mockSkyMaterial);

    // Reset static state
    (SceneBuilder as unknown as { floorInstance: GISFloor | null }).floorInstance = null;
    (SceneBuilder as unknown as { skyboxTextureReady: boolean }).skyboxTextureReady = false;
    (SceneBuilder as unknown as { skyboxReadyCallbacks: Array<() => void> }).skyboxReadyCallbacks =
      [];
    (SceneBuilder as unknown as { hemiLight: HemisphericLight | null }).hemiLight = null;
    (SceneBuilder as unknown as { dirLight: DirectionalLight | null }).dirLight = null;
    (SceneBuilder as unknown as { skyboxMesh: Mesh | null }).skyboxMesh = null;
    (SceneBuilder as unknown as { baseClearColor: Color4 | null }).baseClearColor = null;
    (SceneBuilder as unknown as { baseFogMode: number | null }).baseFogMode = null;
    (SceneBuilder as unknown as { baseFogDensity: number | null }).baseFogDensity = null;
    (SceneBuilder as unknown as { baseFogColor: Color3 | null }).baseFogColor = null;
    (SceneBuilder as unknown as { baseHemiIntensity: number | null }).baseHemiIntensity = null;
    (SceneBuilder as unknown as { baseDirIntensity: number | null }).baseDirIntensity = null;
  });

  describe('buildBaseEnvironment', () => {
    it('should create hemispheric light with correct intensity', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(HemisphericLight).toHaveBeenCalledWith('hemi', expect.any(Object), mockScene);
      expect(mockHemiLight.intensity).toBe(0.7);
    });

    it('should create directional light with correct position and intensity', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(DirectionalLight).toHaveBeenCalledWith('dir', expect.any(Object), mockScene);
      expect(mockDirLight.intensity).toBe(0.35);
    });

    it('should create skybox with correct dimensions', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(MeshBuilder.CreateBox).toHaveBeenCalledWith('skyBox', { size: 10000 }, mockScene);
    });

    it('should apply fog settings to scene', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.fogMode).toBe(Scene.FOGMODE_EXP2);
      expect(mockScene.fogDensity).toBe(0.00025);
      expect(mockScene.fogEnabled).toBe(true);
    });

    it('should create GISFloor instance', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(GISFloor).toHaveBeenCalledWith(mockScene);
      expect(SceneBuilder.floor).toBeDefined();
    });

    it('should set skybox material properties correctly', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockSkyMaterial.backFaceCulling).toBe(false);
      expect(mockSkyMaterial.disableLighting).toBe(true);
      expect(mockSkyMaterial.fogEnabled).toBe(false);
    });

    it('should set skybox mesh properties correctly', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockSkyboxMesh.infiniteDistance).toBe(true);
      expect(mockSkyboxMesh.receiveShadows).toBe(false);
      expect(mockSkyboxMesh.isPickable).toBe(false);
    });

    it('should set cube texture coordinate mode to SKYBOX_MODE', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockCubeTexture.coordinatesMode).toBe(Texture.SKYBOX_MODE);
    });
  });

  describe('floor getter', () => {
    it('should return null when no environment has been built', () => {
      expect(SceneBuilder.floor).toBeNull();
    });

    it('should return GISFloor instance after buildBaseEnvironment', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(SceneBuilder.floor).toBeDefined();
      expect(SceneBuilder.floor).toBeInstanceOf(GISFloor);
    });
  });

  describe('shadowGen', () => {
    it('should always be null', () => {
      expect(SceneBuilder.shadowGen).toBeNull();
    });
  });

  describe('onSkyboxReady', () => {
    it('should call callback immediately if skybox is already ready', () => {
      (SceneBuilder as unknown as { skyboxTextureReady: boolean }).skyboxTextureReady = true;
      const callback = jest.fn();

      SceneBuilder.onSkyboxReady(callback);

      expect(callback).toHaveBeenCalled();
    });

    it('should queue callback if skybox is not ready', () => {
      const callback = jest.fn();

      SceneBuilder.onSkyboxReady(callback);

      expect(callback).not.toHaveBeenCalled();
    });

    it('should call queued callbacks when skybox becomes ready', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      SceneBuilder.onSkyboxReady(callback1);
      SceneBuilder.onSkyboxReady(callback2);

      // Simulate skybox ready via load observable
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);
      const loadCallback = mockCubeTexture.onLoadObservable.add.mock.calls[0][0];
      loadCallback();

      expect(callback1).toHaveBeenCalled();
      expect(callback2).toHaveBeenCalled();
    });

    it('should handle callback errors gracefully', () => {
      const errorCallback = jest.fn(() => {
        throw new Error('Callback error');
      });
      const goodCallback = jest.fn();

      SceneBuilder.onSkyboxReady(errorCallback);
      SceneBuilder.onSkyboxReady(goodCallback);

      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);
      const loadCallback = mockCubeTexture.onLoadObservable.add.mock.calls[0][0];

      expect(() => loadCallback()).not.toThrow();
      expect(goodCallback).toHaveBeenCalled();
    });
  });

  describe('isSkyboxTextureReady', () => {
    it('should return false initially', () => {
      expect(SceneBuilder.isSkyboxTextureReady()).toBe(false);
    });

    it('should return true after skybox is ready', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);
      const loadCallback = mockCubeTexture.onLoadObservable.add.mock.calls[0][0];
      loadCallback();

      expect(SceneBuilder.isSkyboxTextureReady()).toBe(true);
    });
  });

  describe('applyRenderMode', () => {
    beforeEach(() => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);
      (SceneBuilder as unknown as { skyboxMesh: Mesh | null }).skyboxMesh =
        mockSkyboxMesh as unknown as Mesh;
    });

    describe('AR mode', () => {
      it('should disable skybox in AR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'ar');

        expect(mockSkyboxMesh.setEnabled).toHaveBeenCalledWith(false);
      });

      it('should disable fog in AR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'ar');

        expect(mockScene.fogEnabled).toBe(false);
      });

      it('should set transparent clear color in AR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'ar');

        expect(mockScene.clearColor.a).toBe(0);
      });

      it('should enable hemispheric light with intensity 0.9 in AR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'ar');

        expect(mockHemiLight.setEnabled).toHaveBeenCalledWith(true);
        expect(mockHemiLight.intensity).toBe(0.9);
      });

      it('should disable directional light in AR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'ar');

        expect(mockDirLight.setEnabled).toHaveBeenCalledWith(false);
      });
    });

    describe('VR mode', () => {
      it('should enable skybox in VR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'vr');

        expect(mockSkyboxMesh.setEnabled).toHaveBeenCalledWith(true);
      });

      it('should restore fog settings in VR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'vr');

        expect(mockScene.fogMode).toBe(Scene.FOGMODE_EXP2);
        expect(mockScene.fogDensity).toBe(0.00025);
        expect(mockScene.fogEnabled).toBe(true);
      });

      it('should enable and restore hemispheric light intensity in VR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'vr');

        expect(mockHemiLight.setEnabled).toHaveBeenCalledWith(true);
        expect(mockHemiLight.intensity).toBe(0.7);
      });

      it('should enable and restore directional light intensity in VR mode', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'vr');

        expect(mockDirLight.setEnabled).toHaveBeenCalledWith(true);
        expect(mockDirLight.intensity).toBe(0.35);
      });
    });

    describe('mode switching', () => {
      it('should switch from VR to AR correctly', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'vr');
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'ar');

        expect(mockScene.fogEnabled).toBe(false);
        expect(mockSkyboxMesh.setEnabled).toHaveBeenLastCalledWith(false);
      });

      it('should switch from AR to VR correctly', () => {
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'ar');
        SceneBuilder.applyRenderMode(mockScene as unknown as Scene, 'vr');

        expect(mockScene.fogEnabled).toBe(true);
        expect(mockSkyboxMesh.setEnabled).toHaveBeenLastCalledWith(true);
      });
    });
  });

  describe('skybox texture loading', () => {
    it('should register onLoad callback for cube texture', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockCubeTexture.onLoadObservable.add).toHaveBeenCalled();
    });

    it('should register onError callback for cube texture', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockCubeTexture.onErrorObservable.add).toHaveBeenCalled();
    });

    it('should mark skybox ready when texture loads', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);
      const loadCallback = mockCubeTexture.onLoadObservable.add.mock.calls[0][0];

      loadCallback();

      expect(SceneBuilder.isSkyboxTextureReady()).toBe(true);
    });

    it('should mark skybox ready on texture error', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);
      const errorCallback = mockCubeTexture.onErrorObservable.add.mock.calls[0][0];

      errorCallback();

      expect(SceneBuilder.isSkyboxTextureReady()).toBe(true);
    });

    it('should mark skybox ready immediately if texture is already ready', () => {
      mockCubeTexture.isReady = jest.fn(() => true);

      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(SceneBuilder.isSkyboxTextureReady()).toBe(true);
    });

    it('should set isBlocking to false on cube texture', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockCubeTexture.isBlocking).toBe(false);
    });
  });

  describe('material compilation', () => {
    it('should force compile skybox material asynchronously', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockSkyMaterial.forceCompilationAsync).toHaveBeenCalledWith(mockSkyboxMesh);
    });

    it('should handle material compilation errors gracefully', async () => {
      mockSkyMaterial.forceCompilationAsync = jest.fn(() =>
        Promise.reject(new Error('Compile error')),
      );

      expect(() => SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene)).not.toThrow();
    });
  });

  describe('scene cache management', () => {
    it('should reset cached materials', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.resetCachedMaterial).toHaveBeenCalled();
    });

    it('should mark all materials as dirty', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.markAllMaterialsAsDirty).toHaveBeenCalledWith(
        Material.TextureDirtyFlag | Material.MiscDirtyFlag,
      );
    });

    it('should wipe engine caches', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockEngine.wipeCaches).toHaveBeenCalledWith(true);
    });

    it('should handle cache management errors gracefully', () => {
      mockScene.resetCachedMaterial = jest.fn(() => {
        throw new Error('Cache error');
      });

      expect(() => SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene)).not.toThrow();
    });
  });

  describe('fog configuration', () => {
    it('should set correct fog color', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.fogColor.r).toBeCloseTo(0.78);
      expect(mockScene.fogColor.g).toBeCloseTo(0.86);
      expect(mockScene.fogColor.b).toBeCloseTo(0.92);
    });

    it('should set fog mode to EXP2', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.fogMode).toBe(Scene.FOGMODE_EXP2);
    });

    it('should set fog density to 0.00025', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.fogDensity).toBe(0.00025);
    });

    it('should enable fog', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.fogEnabled).toBe(true);
    });

    it('should set clear color to match fog color', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockScene.clearColor.r).toBeCloseTo(0.78);
      expect(mockScene.clearColor.g).toBeCloseTo(0.86);
      expect(mockScene.clearColor.b).toBeCloseTo(0.92);
      expect(mockScene.clearColor.a).toBe(1);
    });
  });

  describe('lighting configuration', () => {
    it('should create hemispheric light at upward direction', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(HemisphericLight).toHaveBeenCalledWith(
        'hemi',
        expect.objectContaining({ x: 0, y: 1, z: 0 }),
        mockScene,
      );
    });

    it('should set hemispheric light intensity to 0.7', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockHemiLight.intensity).toBe(0.7);
    });

    it('should create directional light with downward direction', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(DirectionalLight).toHaveBeenCalledWith(
        'dir',
        expect.objectContaining({ x: -0.3, y: -1, z: -0.3 }),
        mockScene,
      );
    });

    it('should set directional light intensity to 0.35', () => {
      SceneBuilder.buildBaseEnvironment(mockScene as unknown as Scene);

      expect(mockDirLight.intensity).toBe(0.35);
    });
  });
});
