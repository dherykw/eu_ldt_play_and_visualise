// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../setup-babylon-mocks';
import { Scene, Vector3, Mesh } from '@babylonjs/core';
import XRManager from '../../../../src/xr/core/XRManager';
import SceneBuilder from '../../../../src/xr/core/SceneBuilder';
import CameraManager from '../../../../src/xr/core/cameras/CameraManager';
import InteractionManager from '../../../../src/xr/core/interaction/InteractionManager';
import { GISFloor } from '../../../../src/xr/core/floor/GISFloor';

jest.mock('maplibre-gl', () => ({
  Map: jest.fn(),
  NavigationControl: jest.fn(),
  GeolocateControl: jest.fn(),
  ScaleControl: jest.fn(),
  Popup: jest.fn(),
  Marker: jest.fn(),
}));

jest.mock('../../../../src/i18n', () => ({
  default: {
    t: jest.fn((key: string) => key),
    language: 'en',
    changeLanguage: jest.fn(),
  },
}));

jest.mock('@babylonjs/core/XR/webXRFeaturesManager', () => ({
  WebXRFeatureName: {
    BACKGROUND_REMOVER: 'xr-background-remover',
    HAND_TRACKING: 'xr-hand-tracking',
    HIT_TEST: 'xr-hit-test',
    POINTER_SELECTION: 'xr-controller-pointer-selection',
    TELEPORTATION: 'xr-controller-teleportation',
    PHYSICS_CONTROLLERS: 'xr-physics-controller',
    PLANE_DETECTION: 'xr-plane-detection',
    ANCHOR_SYSTEM: 'xr-anchor-system',
    MOVEMENT: 'xr-controller-movement',
    DOM_OVERLAY: 'xr-dom-overlay',
    NEAR_INTERACTION: 'xr-near-interaction',
    MESH_DETECTION: 'xr-mesh-detection',
    IMAGE_TRACKING: 'xr-image-tracking',
    LIGHT_ESTIMATION: 'xr-light-estimation',
    EYE_TRACKING: 'xr-eye-tracking',
    WALKING_LOCOMOTION: 'xr-walking-locomotion',
  },
}));

jest.mock('../../../../src/xr/core/SceneBuilder');
jest.mock('../../../../src/xr/core/cameras/CameraManager');
jest.mock('../../../../src/xr/core/interaction/InteractionManager');
jest.mock('../../../../src/xr/core/floor/GISFloor');
jest.mock('../../../../src/xr/core/terrain/TerrainSystem');
jest.mock('../../../../src/xr/core/performance/CullingManager');
jest.mock('../../../../src/xr/core/interaction/VoiceRecognitionManager');
jest.mock('../../../../src/xr/core/ui/XRUIPanel');
jest.mock('../../../../src/xr/core/render/FeatureMaterialFactory');
jest.mock('../../../../src/xr/core/render/FeatureRenderer');
jest.mock('../../../../src/xr/core/ar/ARSessionController');
jest.mock('../../../../src/xr/core/geo/GeoDataParser');
jest.mock('../../../../src/xr/core/geo/GeoDataController');
jest.mock('../../../../src/xr/core/vr/VRSessionController');

interface MockScene {
  fogMode: number;
  fogDensity: number;
  fogColor: { r: number; g: number; b: number };
  fogEnabled: boolean;
  clearColor: { r: number; g: number; b: number; a: number };
  activeCamera: unknown;
}

interface MockCamera {
  position: Vector3;
  rotation: { y: number };
  attach: jest.Mock;
  update: jest.Mock;
}

interface MockFloor {
  mesh: Mesh | null;
  createBasicFloor: jest.Mock;
  createBBoxFloor: jest.Mock;
  createTilesFloor: jest.Mock;
}

interface MockCameraManager {
  current: {
    camera: MockCamera;
    attach: jest.Mock;
    update: jest.Mock;
  };
  switch: jest.Mock;
}

interface MockInteractionManager {
  onSelect: ((mesh: Mesh) => void) | null;
  raycastFromScreenPoint: jest.Mock;
  selectAndHighlightMesh: jest.Mock;
  clearSelection: jest.Mock;
}

interface MockXRHelper {
  baseExperience: {
    sessionManager: {
      session: unknown;
    };
    camera: {
      rotationQuaternion: unknown;
    };
  };
  input: {
    xrCamera: unknown;
  };
  teleportation: {
    addFloorMesh: jest.Mock;
  };
}

describe('XRManager', () => {
  let mockScene: MockScene;
  let mockCameraManager: MockCameraManager;
  let mockInteractionManager: MockInteractionManager;
  let mockFloor: MockFloor;
  let xrManager: XRManager;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {
      fogMode: 0,
      fogDensity: 0,
      fogColor: { r: 0, g: 0, b: 0 },
      fogEnabled: false,
      clearColor: { r: 0, g: 0, b: 0, a: 1 },
      activeCamera: null,
    } as unknown as MockScene;

    const mockCamera = {
      position: new Vector3(0, 5, 0),
      rotation: { y: 0 },
      attach: jest.fn(),
      update: jest.fn(),
    };

    mockCameraManager = {
      current: {
        camera: mockCamera,
        attach: jest.fn(),
        update: jest.fn(),
      },
      switch: jest.fn(),
    };

    mockInteractionManager = {
      onSelect: null,
      raycastFromScreenPoint: jest.fn(),
      selectAndHighlightMesh: jest.fn(),
      clearSelection: jest.fn(),
    };

    mockFloor = {
      mesh: null,
      createBasicFloor: jest.fn(),
      createBBoxFloor: jest.fn(),
      createTilesFloor: jest.fn(),
    };

    (CameraManager as jest.Mock).mockImplementation(() => mockCameraManager);
    (InteractionManager as jest.Mock).mockImplementation(() => mockInteractionManager);
    Object.defineProperty(SceneBuilder, 'floor', {
      get: jest.fn(() => mockFloor as unknown as GISFloor),
      configurable: true,
    });
    (SceneBuilder.buildBaseEnvironment as jest.Mock) = jest.fn();
    (SceneBuilder.isSkyboxTextureReady as jest.Mock) = jest.fn().mockReturnValue(true);
    (SceneBuilder.onSkyboxReady as jest.Mock) = jest.fn();
    (SceneBuilder.applyRenderMode as jest.Mock) = jest.fn();

    xrManager = new XRManager(mockScene as unknown as Scene);
  });

  describe('constructor', () => {
    it('should initialize with scene', () => {
      expect(xrManager.getScene()).toBe(mockScene);
    });

    it('should create camera manager', () => {
      expect(CameraManager).toHaveBeenCalledWith(mockScene);
    });

    it('should attach camera on initialization', () => {
      expect(mockCameraManager.current.attach).toHaveBeenCalled();
    });

    it('should build base environment', () => {
      expect(SceneBuilder.buildBaseEnvironment).toHaveBeenCalledWith(mockScene);
    });

    it('should enable fog on initialization', () => {
      expect(mockScene.fogEnabled).toBe(true);
    });

    it('should wait for skybox if not ready', () => {
      (SceneBuilder.isSkyboxTextureReady as jest.Mock).mockReturnValue(false);
      void new XRManager(mockScene as unknown as Scene);
      expect(SceneBuilder.onSkyboxReady).toHaveBeenCalled();
    });

    it('should call checkAndNotifySceneReady when skybox becomes ready', () => {
      (SceneBuilder.isSkyboxTextureReady as jest.Mock).mockReturnValue(false);
      let skyboxReadyCallback: (() => void) | null = null;
      (SceneBuilder.onSkyboxReady as jest.Mock).mockImplementation((callback: () => void) => {
        skyboxReadyCallback = callback;
      });

      const manager = new XRManager(mockScene as unknown as Scene);
      const sceneReadyCallback = jest.fn();
      manager.setOnSceneReady(sceneReadyCallback);

      expect(skyboxReadyCallback).not.toBeNull();
      expect(sceneReadyCallback).not.toHaveBeenCalled();

      skyboxReadyCallback!();

      expect(sceneReadyCallback).toHaveBeenCalled();
    });
  });

  describe('getScene', () => {
    it('should return the scene instance', () => {
      expect(xrManager.getScene()).toBe(mockScene);
    });
  });

  describe('pickInteractiveMeshFromScreenPoint', () => {
    it('should delegate to interaction manager', () => {
      const mockMesh = {} as Mesh;
      mockInteractionManager.raycastFromScreenPoint.mockReturnValue(mockMesh);

      const result = xrManager.pickInteractiveMeshFromScreenPoint(100, 200);

      expect(mockInteractionManager.raycastFromScreenPoint).toHaveBeenCalledWith(
        100,
        200,
        undefined,
      );
      expect(result).toBe(mockMesh);
    });

    it('should pass viewport option', () => {
      xrManager.pickInteractiveMeshFromScreenPoint(100, 200, { useViewport: true });

      expect(mockInteractionManager.raycastFromScreenPoint).toHaveBeenCalledWith(100, 200, {
        useViewport: true,
      });
    });

    it('should return null when no mesh found', () => {
      mockInteractionManager.raycastFromScreenPoint.mockReturnValue(null);

      const result = xrManager.pickInteractiveMeshFromScreenPoint(100, 200);

      expect(result).toBeNull();
    });
  });

  describe('selectMesh', () => {
    it('should highlight mesh via interaction manager', () => {
      const mockMesh = {} as Mesh;

      xrManager.selectMesh(mockMesh);

      expect(mockInteractionManager.selectAndHighlightMesh).toHaveBeenCalledWith(mockMesh);
    });

    it('should trigger onSelect callback if set', () => {
      const mockMesh = {} as Mesh;
      const onSelectCallback = jest.fn();
      mockInteractionManager.onSelect = onSelectCallback;

      xrManager.selectMesh(mockMesh);

      expect(onSelectCallback).toHaveBeenCalledWith(mockMesh);
    });

    it('should not error if onSelect callback not set', () => {
      const mockMesh = {} as Mesh;
      mockInteractionManager.onSelect = null;

      expect(() => xrManager.selectMesh(mockMesh)).not.toThrow();
    });
  });

  describe('selectMeshNoHighlight', () => {
    it('should clear selection without highlighting', () => {
      const mockMesh = {} as Mesh;

      xrManager.selectMeshNoHighlight(mockMesh);

      expect(mockInteractionManager.clearSelection).toHaveBeenCalled();
      expect(mockInteractionManager.selectAndHighlightMesh).not.toHaveBeenCalled();
    });

    it('should trigger onSelect callback', () => {
      const mockMesh = {} as Mesh;
      const onSelectCallback = jest.fn();
      mockInteractionManager.onSelect = onSelectCallback;

      xrManager.selectMeshNoHighlight(mockMesh);

      expect(onSelectCallback).toHaveBeenCalledWith(mockMesh);
    });
  });

  describe('setVRMeshSelectionCallback', () => {
    it('should set callback that extracts feature properties', () => {
      const externalCallback = jest.fn();
      const mockMesh = {
        metadata: {
          featureProperties: { name: 'Test Feature' },
        },
      } as unknown as Mesh;

      xrManager.setVRMeshSelectionCallback(externalCallback);
      mockInteractionManager.onSelect?.(mockMesh);

      expect(externalCallback).toHaveBeenCalledWith({ name: 'Test Feature' });
    });

    it('should pass null when no feature properties', () => {
      const externalCallback = jest.fn();
      const mockMesh = { metadata: {} } as unknown as Mesh;

      xrManager.setVRMeshSelectionCallback(externalCallback);
      mockInteractionManager.onSelect?.(mockMesh);

      expect(externalCallback).toHaveBeenCalledWith(null);
    });
  });

  describe('clearSelection', () => {
    it('should delegate to interaction manager', () => {
      xrManager.clearSelection();

      expect(mockInteractionManager.clearSelection).toHaveBeenCalled();
    });
  });

  describe('setCameraMode', () => {
    it('should switch to walk mode', () => {
      xrManager.setCameraMode('walk');

      expect(mockCameraManager.switch).toHaveBeenCalledWith('walk');
    });

    it('should switch to fly mode', () => {
      xrManager.setCameraMode('fly');

      expect(mockCameraManager.switch).toHaveBeenCalledWith('fly');
    });
  });

  describe('updateCamera', () => {
    it('should update camera with delta time', () => {
      xrManager.updateCamera(16);

      expect(mockCameraManager.current.update).toHaveBeenCalledWith(16);
    });

    it('should not update during XR session', () => {
      const mockXRHelper = {
        baseExperience: {
          sessionManager: {
            session: {},
          },
        },
      } as unknown as MockXRHelper;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrManager.onXRReady(mockXRHelper as any, 'immersive-vr');
      mockCameraManager.current.update.mockClear();

      xrManager.updateCamera(16);

      expect(mockCameraManager.current.update).not.toHaveBeenCalled();
    });

    it('should clamp camera to scene limits', () => {
      mockCameraManager.current.camera.position.y = -10;

      xrManager.updateCamera(16);

      expect(mockCameraManager.current.camera.position.y).toBeGreaterThanOrEqual(0);
    });
  });

  describe('setFloorMode', () => {
    it('should create basic floor', () => {
      xrManager.setFloorMode('basic');

      expect(mockFloor.createBasicFloor).toHaveBeenCalled();
    });

    it('should create bbox floor with valid bbox', () => {
      (
        xrManager as unknown as {
          bbox: { minX: number; maxX: number; minZ: number; maxZ: number };
        }
      ).bbox = { minX: 0, maxX: 100, minZ: 0, maxZ: 100 };

      xrManager.setFloorMode('bbox');

      expect(mockFloor.createBBoxFloor).toHaveBeenCalledWith(0, 100, 0, 100);
    });

    it('should create tiles floor', () => {
      xrManager.setFloorMode('tiles');

      expect(mockFloor.createTilesFloor).toHaveBeenCalled();
    });
  });

  describe('onXRReady', () => {
    it('should set xrMode to ar for immersive-ar session', () => {
      const mockXRHelper = {} as unknown as MockXRHelper;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrManager.onXRReady(mockXRHelper as any, 'immersive-ar');

      expect(SceneBuilder.applyRenderMode).toHaveBeenCalledWith(mockScene, 'ar');
    });

    it('should set xrMode to vr for immersive-vr session', () => {
      const mockXRHelper = {} as unknown as MockXRHelper;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrManager.onXRReady(mockXRHelper as any, 'immersive-vr');

      expect(SceneBuilder.applyRenderMode).toHaveBeenCalledWith(mockScene, 'vr');
    });

    it('should set xrMode to none when session ends', () => {
      xrManager.onXRReady(null, null);

      expect(SceneBuilder.applyRenderMode).toHaveBeenCalledWith(mockScene, 'vr');
    });

    it('should apply render mode on session start', () => {
      const mockXRHelper = {} as unknown as MockXRHelper;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrManager.onXRReady(mockXRHelper as any, 'immersive-vr');

      expect(SceneBuilder.applyRenderMode).toHaveBeenCalled();
    });

    it('should disable floor mesh when terrain is active in VR mode', () => {
      const mockTerrainMesh = {
        position: { y: 0 },
        isVisible: true,
      };
      const mockTerrainSystem = {
        getHeightmapResult: jest.fn(() => ({ heightmap: [] })),
        getTerrainMesh: jest.fn(() => mockTerrainMesh),
        disposeTerrain: jest.fn(),
        hasTerrain: jest.fn(() => false),
      };
      const mockXRHelper = {
        teleportation: { addFloorMesh: jest.fn() },
      } as unknown as MockXRHelper;

      (
        xrManager as unknown as {
          terrainSystem: {
            getHeightmapResult: jest.Mock;
            getTerrainMesh: jest.Mock;
            disposeTerrain: jest.Mock;
            hasTerrain: jest.Mock;
          };
        }
      ).terrainSystem = mockTerrainSystem;

      mockFloor.mesh = {
        isVisible: true,
        setEnabled: jest.fn(),
        parent: null,
        scaling: { setAll: jest.fn() },
      } as unknown as Mesh;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrManager.onXRReady(mockXRHelper as any, 'immersive-vr');

      expect(mockFloor.mesh.setEnabled).toHaveBeenCalledWith(false);
      expect((mockFloor.mesh as { isVisible: boolean }).isVisible).toBe(false);
    });
  });

  describe('rotateYaw', () => {
    it('should not rotate in non-VR mode', () => {
      const initialY = mockCameraManager.current.camera.rotation.y;

      xrManager.rotateYaw(0.1);

      expect(mockCameraManager.current.camera.rotation.y).toBe(initialY);
    });

    it('should rotate camera in VR mode', () => {
      const mockXRHelper = {} as unknown as MockXRHelper;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrManager.onXRReady(mockXRHelper as any, 'immersive-vr');
      const initialY = mockCameraManager.current.camera.rotation.y;

      xrManager.rotateYaw(0.5);

      expect(mockCameraManager.current.camera.rotation.y).toBe(initialY + 0.5);
    });
  });

  describe('clampCameraToSceneLimits', () => {
    it('should not clamp in AR mode', () => {
      const mockXRHelper = {} as unknown as MockXRHelper;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrManager.onXRReady(mockXRHelper as any, 'immersive-ar');
      mockCameraManager.current.camera.position.y = -100;

      xrManager.clampCameraToSceneLimits();

      expect(mockCameraManager.current.camera.position.y).toBe(-100);
    });

    it('should clamp camera Y position above floor', () => {
      const mockFloorMesh = { position: { y: 0 } } as unknown as Mesh;
      mockFloor.mesh = mockFloorMesh;
      mockCameraManager.current.camera.position.y = -5;

      xrManager.clampCameraToSceneLimits(1);

      expect(mockCameraManager.current.camera.position.y).toBe(1);
    });

    it('should clamp camera within bounds', () => {
      (
        xrManager as unknown as {
          bbox: { minX: number; maxX: number; minZ: number; maxZ: number };
        }
      ).bbox = { minX: 0, maxX: 100, minZ: 0, maxZ: 100 };
      mockCameraManager.current.camera.position.x = 150;
      mockCameraManager.current.camera.position.z = -50;

      xrManager.clampCameraToSceneLimits();

      expect(mockCameraManager.current.camera.position.x).toBe(100);
      expect(mockCameraManager.current.camera.position.z).toBe(0);
    });
  });

  describe('getCentroid', () => {
    it('should return null initially', () => {
      expect(xrManager.getCentroid()).toBeNull();
    });

    it('should return centroid after being set', () => {
      const centroid = new Vector3(10, 0, 20);
      (xrManager as unknown as { centroid: Vector3 }).centroid = centroid;

      expect(xrManager.getCentroid()).toBe(centroid);
    });
  });

  describe('dispose', () => {
    it('should clear meshes map', () => {
      const map = (xrManager as unknown as { meshByFeatureKey: Map<string, Mesh> })
        .meshByFeatureKey;
      map.set('test', {} as Mesh);

      xrManager.dispose();

      expect(map.size).toBe(0);
    });

    it('should clear obstacle meshes', () => {
      const mockMesh = { isDisposed: jest.fn(() => false), dispose: jest.fn() } as unknown as Mesh;
      (xrManager as unknown as { obstacleMeshes: Mesh[] }).obstacleMeshes.push(mockMesh);

      xrManager.dispose();

      expect(mockMesh.dispose).toHaveBeenCalled();
      expect((xrManager as unknown as { obstacleMeshes: Mesh[] }).obstacleMeshes.length).toBe(0);
    });

    it('should not error when disposing already disposed meshes', () => {
      const mockMesh = { isDisposed: jest.fn(() => true), dispose: jest.fn() } as unknown as Mesh;
      (xrManager as unknown as { obstacleMeshes: Mesh[] }).obstacleMeshes.push(mockMesh);

      expect(() => xrManager.dispose()).not.toThrow();
      expect(mockMesh.dispose).not.toHaveBeenCalled();
    });
  });

  describe('handleXRSessionEnded', () => {
    it('should restore active camera', () => {
      xrManager.handleXRSessionEnded();

      expect(mockScene.activeCamera).toBe(mockCameraManager.current.camera);
    });

    it('should reattach camera', () => {
      mockCameraManager.current.attach.mockClear();

      xrManager.handleXRSessionEnded();

      expect(mockCameraManager.current.attach).toHaveBeenCalled();
    });
  });

  describe('setOnSceneReady', () => {
    it('should set scene ready callback', () => {
      const callback = jest.fn();

      xrManager.setOnSceneReady(callback);

      (xrManager as unknown as { checkAndNotifySceneReady: () => void }).checkAndNotifySceneReady();
      expect(callback).toHaveBeenCalled();
    });

    it('should allow null callback', () => {
      xrManager.setOnSceneReady(null);

      expect(() =>
        (
          xrManager as unknown as { checkAndNotifySceneReady: () => void }
        ).checkAndNotifySceneReady(),
      ).not.toThrow();
    });

    it('should not call callback when tiles are pending', () => {
      const callback = jest.fn();
      xrManager.setOnSceneReady(callback);
      (xrManager as unknown as { pendingTileLoad: number }).pendingTileLoad = 1;

      (xrManager as unknown as { checkAndNotifySceneReady: () => void }).checkAndNotifySceneReady();

      expect(callback).not.toHaveBeenCalled();
    });

    it('should not call callback when scene assets are pending', () => {
      const callback = jest.fn();
      xrManager.setOnSceneReady(callback);
      (xrManager as unknown as { pendingSceneAssets: number }).pendingSceneAssets = 1;

      (xrManager as unknown as { checkAndNotifySceneReady: () => void }).checkAndNotifySceneReady();

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('voice recognition', () => {
    let mockVoiceManager: {
      isSupported: jest.Mock;
      start: jest.Mock;
      stop: jest.Mock;
      getIsListening: jest.Mock;
      onCommandDetected: ((command: string, confidence: number, transcript: string) => void) | null;
    };

    beforeEach(() => {
      mockVoiceManager = (
        xrManager as unknown as {
          voiceRecognitionManager: {
            isSupported: jest.Mock;
            start: jest.Mock;
            stop: jest.Mock;
            getIsListening: jest.Mock;
            onCommandDetected:
              | ((command: string, confidence: number, transcript: string) => void)
              | null;
          };
        }
      ).voiceRecognitionManager;
    });

    it('should start voice recognition if supported', () => {
      mockVoiceManager.isSupported.mockReturnValue(true);

      xrManager.startVoiceRecognition();

      expect(mockVoiceManager.start).toHaveBeenCalled();
    });

    it('should not start voice recognition if not supported', () => {
      mockVoiceManager.isSupported.mockReturnValue(false);

      xrManager.startVoiceRecognition();

      expect(mockVoiceManager.start).not.toHaveBeenCalled();
    });

    it('should stop voice recognition', () => {
      xrManager.stopVoiceRecognition();

      expect(mockVoiceManager.stop).toHaveBeenCalled();
    });

    it('should return if voice recognition is supported', () => {
      mockVoiceManager.isSupported.mockReturnValue(true);

      expect(xrManager.isVoiceRecognitionSupported()).toBe(true);

      mockVoiceManager.isSupported.mockReturnValue(false);

      expect(xrManager.isVoiceRecognitionSupported()).toBe(false);
    });

    it('should return if voice is listening', () => {
      mockVoiceManager.getIsListening.mockReturnValue(true);

      expect(xrManager.isVoiceListening()).toBe(true);

      mockVoiceManager.getIsListening.mockReturnValue(false);

      expect(xrManager.isVoiceListening()).toBe(false);
    });

    it('should set voice command callback', () => {
      const callback = jest.fn();

      xrManager.setVoiceCommandCallback(callback);

      expect(mockVoiceManager.onCommandDetected).toBe(callback);
    });
  });

  describe('VR UI Panel', () => {
    let mockVRController: {
      updateUIPanel: jest.Mock;
      teleportToLastTarget: jest.Mock;
      toggleInfoOverlay: jest.Mock;
      isInfoOverlayActive: jest.Mock;
    };

    beforeEach(() => {
      mockVRController = (
        xrManager as unknown as {
          vrSessionController: {
            updateUIPanel: jest.Mock;
            teleportToLastTarget: jest.Mock;
            toggleInfoOverlay: jest.Mock;
            isInfoOverlayActive: jest.Mock;
          };
        }
      ).vrSessionController;
    });

    it('should update UI panel', () => {
      xrManager.updateUIPanel();

      expect(mockVRController.updateUIPanel).toHaveBeenCalled();
    });

    it('should teleport to last target', () => {
      mockVRController.teleportToLastTarget.mockReturnValue(true);

      const result = xrManager.teleportToLastTarget();

      expect(result).toBe(true);
      expect(mockVRController.teleportToLastTarget).toHaveBeenCalled();
    });

    it('should toggle info overlay', () => {
      mockVRController.toggleInfoOverlay.mockReturnValue(true);

      const result = xrManager.toggleInfoOverlay();

      expect(result).toBe(true);
      expect(mockVRController.toggleInfoOverlay).toHaveBeenCalled();
    });

    it('should return if info overlay is active', () => {
      mockVRController.isInfoOverlayActive.mockReturnValue(true);

      const result = xrManager.isInfoOverlayActive();

      expect(result).toBe(true);
      expect(mockVRController.isInfoOverlayActive).toHaveBeenCalled();
    });
  });

  describe('GeoJSON and data loading', () => {
    let mockGeoDataController: {
      loadGeoJSON: jest.Mock;
      updateGeoData: jest.Mock;
    };

    beforeEach(() => {
      mockGeoDataController = (
        xrManager as unknown as {
          geoDataController: {
            loadGeoJSON: jest.Mock;
            updateGeoData: jest.Mock;
          };
        }
      ).geoDataController;
    });

    it('should load GeoJSON data', async () => {
      const mockData = { type: 'FeatureCollection', features: [] };
      mockGeoDataController.loadGeoJSON.mockResolvedValue(undefined);

      await xrManager.loadGeoJSON(mockData);

      expect(mockGeoDataController.loadGeoJSON).toHaveBeenCalledWith(mockData);
    });

    it('should update GeoData', async () => {
      const mockData = { type: 'FeatureCollection', features: [] };
      mockGeoDataController.updateGeoData.mockResolvedValue(undefined);

      await xrManager.updateGeoData(mockData);

      expect(mockGeoDataController.updateGeoData).toHaveBeenCalledWith(mockData);
    });
  });

  describe('XR Loading overlay', () => {
    it('should hide loading overlay when visible is false', () => {
      const mockPlane = { setEnabled: jest.fn() };
      (xrManager as unknown as { xrLoadingPlane: { setEnabled: jest.Mock } }).xrLoadingPlane =
        mockPlane;

      xrManager.setXRLoadingVisible(false);

      expect(mockPlane.setEnabled).toHaveBeenCalledWith(false);
    });

    it('should not show loading overlay without XR session', () => {
      const mockPlane = { setEnabled: jest.fn() };
      (
        xrManager as unknown as { xrLoadingPlane: { setEnabled: jest.Mock } | null }
      ).xrLoadingPlane = mockPlane;

      xrManager.setXRLoadingVisible(true);

      expect(mockPlane.setEnabled).not.toHaveBeenCalled();
    });

    it('should create and show loading overlay with active XR session', () => {
      const mockXRCamera = { position: new Vector3(0, 0, 0) };
      const mockXRHelper = {
        baseExperience: {
          sessionManager: { session: {} },
          camera: mockXRCamera,
        },
        input: { xrCamera: mockXRCamera },
      };

      (xrManager as unknown as { xrHelper: unknown }).xrHelper = mockXRHelper;
      (xrManager as unknown as { xrLoadingPlane: null }).xrLoadingPlane = null;
      (xrManager as unknown as { xrLoadingMaterial: null }).xrLoadingMaterial = null;

      xrManager.setXRLoadingVisible(true);

      const loadingPlane = (xrManager as unknown as { xrLoadingPlane: unknown }).xrLoadingPlane;
      expect(loadingPlane).toBeTruthy();
      expect((loadingPlane as { setEnabled: jest.Mock }).setEnabled).toHaveBeenCalledWith(true);
      expect((loadingPlane as { parent: unknown }).parent).toBe(mockXRCamera);
    });
  });

  describe('AR session handling', () => {
    it('should teardown AR session when ending', () => {
      const mockARController = { teardownSession: jest.fn() };
      (
        xrManager as unknown as {
          xrMode: string;
          arSessionController: { teardownSession: jest.Mock };
        }
      ).xrMode = 'ar';
      (
        xrManager as unknown as { arSessionController: { teardownSession: jest.Mock } }
      ).arSessionController = mockARController;

      xrManager.handleXRSessionEnded();

      expect(mockARController.teardownSession).toHaveBeenCalled();
    });

    it('should stop voice recognition when ending VR session', () => {
      const mockVoiceManager = { stop: jest.fn() };
      (
        xrManager as unknown as {
          xrMode: string;
          voiceRecognitionManager: { stop: jest.Mock };
        }
      ).xrMode = 'vr';
      (
        xrManager as unknown as { voiceRecognitionManager: { stop: jest.Mock } }
      ).voiceRecognitionManager = mockVoiceManager;

      xrManager.handleXRSessionEnded();

      expect(mockVoiceManager.stop).toHaveBeenCalled();
    });
  });

  describe('clampCameraToSceneLimits', () => {
    beforeEach(() => {
      (
        xrManager as unknown as {
          originLon0: number;
          originLat0: number;
          worldOffset: { x: number; y: number; z: number };
        }
      ).originLon0 = 0;
      (xrManager as unknown as { originLat0: number }).originLat0 = 0;
      (xrManager as unknown as { worldOffset: { x: number; y: number; z: number } }).worldOffset = {
        x: 0,
        y: 0,
        z: 0,
      };
    });

    it('should clamp camera Y position with terrain', () => {
      const mockTerrainSystem = {
        getHeightmapResult: jest.fn(() => ({
          width: 100,
          height: 100,
          data: new Float32Array(100),
        })),
        sampleTerrainScaled: jest.fn(() => 10),
        getTerrainMesh: jest.fn(() => ({ position: { y: 0 } })),
      };

      (
        xrManager as unknown as {
          terrainSystem: {
            getHeightmapResult: jest.Mock;
            sampleTerrainScaled: jest.Mock;
            getTerrainMesh: jest.Mock;
          };
        }
      ).terrainSystem = mockTerrainSystem;

      mockCameraManager.current.camera.position.y = 5;
      (xrManager as unknown as { xrMode: string }).xrMode = 'none';

      (xrManager as unknown as { clampCameraToSceneLimits: () => void }).clampCameraToSceneLimits();

      expect(mockCameraManager.current.camera.position.y).toBeGreaterThanOrEqual(10);
    });

    it('should clamp camera position within bbox bounds', () => {
      (
        xrManager as unknown as { bbox: { minX: number; maxX: number; minZ: number; maxZ: number } }
      ).bbox = {
        minX: -100,
        maxX: 100,
        minZ: -100,
        maxZ: 100,
      };

      mockCameraManager.current.camera.position.x = 10000;
      mockCameraManager.current.camera.position.z = 10000;
      (xrManager as unknown as { xrMode: string }).xrMode = 'none';

      (xrManager as unknown as { clampCameraToSceneLimits: () => void }).clampCameraToSceneLimits();

      expect(mockCameraManager.current.camera.position.x).toBe(100);
      expect(mockCameraManager.current.camera.position.z).toBe(100);
    });

    it('should clamp camera with Web Mercator terrain', () => {
      (xrManager as unknown as { floorMode: string }).floorMode = 'tiles';
      (xrManager as unknown as { xrMode: string }).xrMode = 'none';

      const originLon0 = 4.3517;
      const originLat0 = 50.8503;
      (xrManager as unknown as { originLon0: number }).originLon0 = originLon0;
      (xrManager as unknown as { originLat0: number }).originLat0 = originLat0;

      const worldOffset = { x: 1000, y: 0, z: 500 };
      (xrManager as unknown as { worldOffset: { x: number; y: number; z: number } }).worldOffset =
        worldOffset;

      const mockHeightmapResult = {
        width: 256,
        height: 256,
        data: new Float32Array(256 * 256),
      };
      const terrainHeight = 25.5;
      const terrainMeshYPos = 5.0;

      const mockTerrainSystem = {
        getHeightmapResult: jest.fn(() => mockHeightmapResult),
        sampleTerrainScaled: jest.fn(() => terrainHeight),
        getTerrainMesh: jest.fn(() => ({ position: { y: terrainMeshYPos } })),
      };

      (
        xrManager as unknown as {
          terrainSystem: {
            getHeightmapResult: jest.Mock;
            sampleTerrainScaled: jest.Mock;
            getTerrainMesh: jest.Mock;
          };
        }
      ).terrainSystem = mockTerrainSystem;

      mockCameraManager.current.camera.position.x = 2000;
      mockCameraManager.current.camera.position.y = 10;
      mockCameraManager.current.camera.position.z = 1500;

      const geoBounds = {
        minLon: 4.3,
        maxLon: 4.4,
        minLat: 50.8,
        maxLat: 50.9,
      };
      (
        xrManager as unknown as {
          geoBounds: { minLon: number; maxLon: number; minLat: number; maxLat: number };
        }
      ).geoBounds = geoBounds;

      xrManager.clampCameraToSceneLimits(0.5);

      expect(mockTerrainSystem.sampleTerrainScaled).toHaveBeenCalled();

      const expectedMinY = terrainHeight + terrainMeshYPos + 0.5;
      expect(mockCameraManager.current.camera.position.y).toBeGreaterThanOrEqual(expectedMinY);

      expect(mockTerrainSystem.getHeightmapResult).toHaveBeenCalled();
      expect(mockTerrainSystem.getTerrainMesh).toHaveBeenCalled();
    });

    it('should clamp camera using basic projection (non-Web Mercator)', () => {
      (xrManager as unknown as { floorMode: string }).floorMode = 'basic';
      (xrManager as unknown as { xrMode: string }).xrMode = 'none';

      const originLon0 = 10.0;
      const originLat0 = 45.0;
      (xrManager as unknown as { originLon0: number }).originLon0 = originLon0;
      (xrManager as unknown as { originLat0: number }).originLat0 = originLat0;

      const worldOffset = { x: 500, y: 0, z: 300 };
      (xrManager as unknown as { worldOffset: { x: number; y: number; z: number } }).worldOffset =
        worldOffset;

      const mockHeightmapResult = {
        width: 128,
        height: 128,
        data: new Float32Array(128 * 128),
      };
      const terrainHeight = 15.0;
      const terrainMeshYPos = 2.0;

      const mockTerrainSystem = {
        getHeightmapResult: jest.fn(() => mockHeightmapResult),
        sampleTerrainScaled: jest.fn(() => terrainHeight),
        getTerrainMesh: jest.fn(() => ({ position: { y: terrainMeshYPos } })),
      };

      (xrManager as unknown as { terrainSystem: unknown }).terrainSystem = mockTerrainSystem;

      mockCameraManager.current.camera.position.x = 1000;
      mockCameraManager.current.camera.position.y = 5;
      mockCameraManager.current.camera.position.z = 800;

      xrManager.clampCameraToSceneLimits(1.0);

      expect(mockTerrainSystem.sampleTerrainScaled).toHaveBeenCalled();

      const expectedMinY = terrainHeight + terrainMeshYPos + 1.0;
      expect(mockCameraManager.current.camera.position.y).toBeGreaterThanOrEqual(expectedMinY);

      expect(mockTerrainSystem.getHeightmapResult).toHaveBeenCalled();
      expect(mockTerrainSystem.getTerrainMesh).toHaveBeenCalled();
    });
  });

  describe('floor mode', () => {
    it('should create tiles floor when no bbox or geobounds available', () => {
      (xrManager as unknown as { bbox: null }).bbox = null;
      (xrManager as unknown as { geoBounds: null }).geoBounds = null;

      xrManager.setFloorMode('tiles');

      expect(mockFloor.createTilesFloor).toHaveBeenCalled();
    });

    it('should handle tiles mode with terrain mesh', () => {
      const mockTerrainMesh = { dispose: jest.fn() };
      const mockTerrainSystem = {
        getTerrainMesh: jest.fn(() => mockTerrainMesh),
        disposeTerrain: jest.fn(),
        hasTerrain: jest.fn(() => false),
      };

      (
        xrManager as unknown as {
          terrainSystem: {
            getTerrainMesh: jest.Mock;
            disposeTerrain: jest.Mock;
            hasTerrain: jest.Mock;
          };
        }
      ).terrainSystem = mockTerrainSystem;

      xrManager.setFloorMode('tiles');

      expect(mockTerrainSystem.disposeTerrain).toHaveBeenCalled();
    });

    it('should handle floor with active terrain and add to teleportation in VR mode', () => {
      const mockTerrainMesh = {
        position: { y: 0 },
        isVisible: true,
        setEnabled: jest.fn(),
      };
      const mockXRHelper = {
        teleportation: { addFloorMesh: jest.fn() },
      };
      const mockTerrainSystem = {
        getTerrainMesh: jest.fn(() => mockTerrainMesh),
        hasTerrain: jest.fn(() => true),
        disposeTerrain: jest.fn(),
      };

      (xrManager as unknown as { xrHelper: unknown }).xrHelper = mockXRHelper;
      (xrManager as unknown as { xrMode: string }).xrMode = 'vr';
      (
        xrManager as unknown as {
          terrainSystem: {
            getTerrainMesh: jest.Mock;
            hasTerrain: jest.Mock;
            disposeTerrain: jest.Mock;
          };
        }
      ).terrainSystem = mockTerrainSystem;

      mockFloor.mesh = { isVisible: true, setEnabled: jest.fn() } as unknown as Mesh;

      xrManager.setFloorMode('basic');

      expect(mockTerrainSystem.hasTerrain).toHaveBeenCalled();
      expect(mockFloor.mesh.setEnabled).toHaveBeenCalledWith(false);
      expect(mockXRHelper.teleportation.addFloorMesh).toHaveBeenCalledWith(mockTerrainMesh);
    });

    it('should create tiles floor with geoBounds and overlay system', () => {
      const geoBounds = {
        minLon: 4.3,
        maxLon: 4.4,
        minLat: 50.8,
        maxLat: 50.9,
      };
      const originLon0 = 4.35;
      const originLat0 = 50.85;

      (xrManager as unknown as { geoBounds: unknown }).geoBounds = geoBounds;
      (xrManager as unknown as { originLon0: number }).originLon0 = originLon0;
      (xrManager as unknown as { originLat0: number }).originLat0 = originLat0;
      (xrManager as unknown as { worldOffset: { x: number; z: number } }).worldOffset = {
        x: 0,
        z: 0,
      };
      (xrManager as unknown as { bbox: unknown }).bbox = {
        minX: -1000,
        maxX: 1000,
        minZ: -1000,
        maxZ: 1000,
      };

      const mockTerrainSystem = {
        createFloorOverlays: jest.fn(),
        getTerrainMesh: jest.fn(() => null),
        hasTerrain: jest.fn(() => false),
        disposeTerrain: jest.fn(),
      };

      (xrManager as unknown as { terrainSystem: unknown }).terrainSystem = mockTerrainSystem;

      const mockFloorMesh = {
        setEnabled: jest.fn(),
        isPickable: false,
        isVisible: true,
        visibility: 0,
      };
      mockFloor.mesh = mockFloorMesh as unknown as Mesh;

      xrManager.setFloorMode('tiles');

      expect(mockTerrainSystem.createFloorOverlays).toHaveBeenCalled();
      expect(mockFloorMesh.setEnabled).toHaveBeenCalledWith(true);
      expect(mockFloorMesh.isPickable).toBe(false);
    });
  });

  describe('AR DOM overlay and culling', () => {
    it('should set AR DOM overlay element and update culling system', () => {
      const mockARController = {
        setDomOverlayElement: jest.fn(),
        setupSession: jest.fn(),
        teardownSession: jest.fn(),
      };

      const mockCullingManager = {
        update: jest.fn(),
      };

      (
        xrManager as unknown as { arSessionController: { setDomOverlayElement: jest.Mock } }
      ).arSessionController = mockARController;
      (xrManager as unknown as { cullingManager: { update: jest.Mock } }).cullingManager =
        mockCullingManager;

      const mockElement = document.createElement('div');
      xrManager.setARDomOverlayElement(mockElement);

      expect(mockARController.setDomOverlayElement).toHaveBeenCalledWith(mockElement);

      xrManager.setARDomOverlayElement(null);
      expect(mockARController.setDomOverlayElement).toHaveBeenCalledWith(null);

      xrManager.updateCulling();
      expect(mockCullingManager.update).toHaveBeenCalledWith(mockCameraManager.current.camera);
    });
  });
});
