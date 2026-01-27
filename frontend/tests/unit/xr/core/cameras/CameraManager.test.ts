// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Scene, Camera, Observable } from '@babylonjs/core';
import CameraManager from '../../../../../src/xr/core/cameras/CameraManager';
import CameraGISFreeFly from '../../../../../src/xr/core/cameras/CameraGISFreeFly';
import CameraGISWalkable from '../../../../../src/xr/core/cameras/CameraGISWalkable';

jest.mock('../../../../../src/xr/core/cameras/CameraGISFreeFly');
jest.mock('../../../../../src/xr/core/cameras/CameraGISWalkable');

describe('CameraManager', () => {
  let mockScene: Scene;
  let mockEngine: { getRenderingCanvas: jest.Mock };
  let mockCanvas: HTMLCanvasElement;
  let cameraManager: CameraManager;
  let keyboardObservable: Observable<{ type: number; event: { key: string } }>;

  beforeEach(() => {
    mockCanvas = document.createElement('canvas');
    mockCanvas.width = 800;
    mockCanvas.height = 600;

    mockEngine = {
      getRenderingCanvas: jest.fn(() => mockCanvas),
    };

    keyboardObservable = new Observable();

    mockScene = {
      getEngine: jest.fn(() => mockEngine),
      onKeyboardObservable: keyboardObservable,
      activeCamera: null,
    } as unknown as Scene;

    jest.clearAllMocks();

    // Setup mock camera instances
    const mockFreeFlyCamera = {
      attach: jest.fn(),
      detach: jest.fn(),
      update: jest.fn(),
      camera: { name: 'FreeFlyCamera' } as Camera,
    };

    const mockWalkableCamera = {
      attach: jest.fn(),
      detach: jest.fn(),
      update: jest.fn(),
      camera: { name: 'WalkableCamera' } as Camera,
    };

    (CameraGISFreeFly as jest.Mock).mockImplementation(() => mockFreeFlyCamera);
    (CameraGISWalkable as jest.Mock).mockImplementation(() => mockWalkableCamera);

    cameraManager = new CameraManager(mockScene);
  });

  describe('initialization', () => {
    it('should initialize with FreeFly camera by default', () => {
      expect(CameraGISFreeFly).toHaveBeenCalled();
    });

    it('should attach the initial camera', () => {
      const mockFreeFlyCamera = (CameraGISFreeFly as jest.Mock).mock.results[0].value;
      expect(mockFreeFlyCamera.attach).toHaveBeenCalled();
    });

    it('should set the initial camera as active', () => {
      const mockFreeFlyCamera = (CameraGISFreeFly as jest.Mock).mock.results[0].value;
      expect(mockScene.activeCamera).toBe(mockFreeFlyCamera.camera);
    });

    it('should pass scene to initial camera constructor', () => {
      expect(CameraGISFreeFly).toHaveBeenCalledWith(mockScene);
    });
  });

  describe('switch', () => {
    it('should switch to walkable camera', () => {
      cameraManager.switch('walk');
      expect(CameraGISWalkable).toHaveBeenCalled();
    });

    it('should switch to fly camera', () => {
      cameraManager.switch('fly');
      expect(CameraGISFreeFly).toHaveBeenCalledTimes(2);
    });

    it('should detach previous camera before switching', () => {
      const mockFreeFlyCamera = (CameraGISFreeFly as jest.Mock).mock.results[0].value;
      cameraManager.switch('walk');
      expect(mockFreeFlyCamera.detach).toHaveBeenCalled();
    });

    it('should attach new camera after switching', () => {
      cameraManager.switch('walk');
      const mockWalkableCamera = (CameraGISWalkable as jest.Mock).mock.results[0].value;
      expect(mockWalkableCamera.attach).toHaveBeenCalled();
    });

    it('should set active camera in scene', () => {
      cameraManager.switch('walk');
      const mockWalkableCamera = (CameraGISWalkable as jest.Mock).mock.results[0].value;
      expect(mockScene.activeCamera).toBe(mockWalkableCamera.camera);
    });

    it('should handle multiple switches', () => {
      cameraManager.switch('walk');
      cameraManager.switch('fly');
      cameraManager.switch('walk');

      expect(CameraGISWalkable).toHaveBeenCalledTimes(2);
      expect(CameraGISFreeFly).toHaveBeenCalledTimes(2);
    });

    it('should maintain correct camera after multiple switches', () => {
      cameraManager.switch('walk');
      const mockWalkableCamera = (CameraGISWalkable as jest.Mock).mock.results[0].value;
      mockWalkableCamera.camera = { name: 'WalkableCamera' } as Camera;

      cameraManager.switch('fly');
      const mockFreeFlyCamera2 = (CameraGISFreeFly as jest.Mock).mock.results[1].value;
      mockFreeFlyCamera2.camera = { name: 'FreeFlyCamera' } as Camera;

      expect(cameraManager.current.camera).toBe(mockFreeFlyCamera2.camera);
    });
  });

  describe('update', () => {
    it('should call update on current camera with delta', () => {
      const mockFreeFlyCamera = (CameraGISFreeFly as jest.Mock).mock.results[0].value;
      cameraManager.update(0.016);
      expect(mockFreeFlyCamera.update).toHaveBeenCalledWith(0.016);
    });

    it('should pass delta to walkable camera after switch', () => {
      cameraManager.switch('walk');
      const mockWalkableCamera = (CameraGISWalkable as jest.Mock).mock.results[0].value;
      cameraManager.update(0.016);
      expect(mockWalkableCamera.update).toHaveBeenCalledWith(0.016);
    });

    it('should handle different delta values', () => {
      const mockFreeFlyCamera = (CameraGISFreeFly as jest.Mock).mock.results[0].value;
      const deltas = [0.016, 0.033, 0.05];

      deltas.forEach((delta) => {
        cameraManager.update(delta);
      });

      deltas.forEach((delta) => {
        expect(mockFreeFlyCamera.update).toHaveBeenCalledWith(delta);
      });
    });

    it('should call update on the active camera after switching', () => {
      cameraManager.switch('walk');
      const mockWalkableCamera = (CameraGISWalkable as jest.Mock).mock.results[0].value;

      cameraManager.update(0.016);

      expect(mockWalkableCamera.update).toHaveBeenCalledWith(0.016);
    });
  });

  describe('current', () => {
    it('should return current camera instance', () => {
      const mockFreeFlyCamera = (CameraGISFreeFly as jest.Mock).mock.results[0].value;
      expect(cameraManager.current).toBe(mockFreeFlyCamera);
    });

    it('should return walkable camera after switch to walk', () => {
      cameraManager.switch('walk');
      const mockWalkableCamera = (CameraGISWalkable as jest.Mock).mock.results[0].value;
      expect(cameraManager.current).toBe(mockWalkableCamera);
    });

    it('should return fly camera after switch to fly', () => {
      cameraManager.switch('walk');
      cameraManager.switch('fly');
      const mockFreeFlyCamera = (CameraGISFreeFly as jest.Mock).mock.results[1].value;
      expect(cameraManager.current).toBe(mockFreeFlyCamera);
    });

    it('should always return the current active camera', () => {
      const initialCamera = cameraManager.current;
      cameraManager.switch('walk');
      const walkCamera = cameraManager.current;
      expect(walkCamera).not.toBe(initialCamera);

      cameraManager.switch('fly');
      const flyCamera = cameraManager.current;
      expect(flyCamera).not.toBe(walkCamera);
    });
  });

  describe('camera mode validation', () => {
    it('should accept walk mode', () => {
      expect(() => cameraManager.switch('walk')).not.toThrow();
    });

    it('should accept fly mode', () => {
      expect(() => cameraManager.switch('fly')).not.toThrow();
    });

    it('should create walkable camera for walk mode', () => {
      cameraManager.switch('walk');
      expect(CameraGISWalkable).toHaveBeenCalled();
    });

    it('should create free fly camera for fly mode', () => {
      cameraManager.switch('fly');
      expect(CameraGISFreeFly).toHaveBeenCalledTimes(2); // init + switch
    });
  });

  describe('scene integration', () => {
    it('should use the provided scene', () => {
      expect(CameraGISFreeFly).toHaveBeenCalledWith(mockScene);
    });

    it('should update scene active camera on switch', () => {
      cameraManager.switch('walk');
      const mockWalkableCamera = (CameraGISWalkable as jest.Mock).mock.results[0].value;
      expect(mockScene.activeCamera).toBe(mockWalkableCamera.camera);
    });

    it('should pass scene to all camera instances', () => {
      cameraManager.switch('walk');
      expect(CameraGISWalkable).toHaveBeenCalledWith(mockScene);

      cameraManager.switch('fly');
      expect(CameraGISFreeFly).toHaveBeenCalledWith(mockScene);
    });
  });
});
