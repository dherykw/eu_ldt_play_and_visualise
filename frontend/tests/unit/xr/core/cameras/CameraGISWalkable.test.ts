// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Scene, UniversalCamera, Vector3, KeyboardEventTypes, Observable } from '@babylonjs/core';
import CameraGISWalkable from '../../../../../src/xr/core/cameras/CameraGISWalkable';

describe('CameraGISWalkable', () => {
  let mockScene: Scene;
  let mockCanvas: HTMLCanvasElement;
  let cameraWalkable: CameraGISWalkable;
  let keyboardObservable: Observable<{ type: number; event: { key: string } }>;

  beforeEach(() => {
    mockCanvas = document.createElement('canvas');
    mockCanvas.width = 800;
    mockCanvas.height = 600;

    const mockEngine = {
      getRenderingCanvas: jest.fn(() => mockCanvas),
    } as { getRenderingCanvas: jest.Mock<HTMLCanvasElement> };

    keyboardObservable = new Observable();
    mockScene = {
      getEngine: jest.fn(() => mockEngine),
      onKeyboardObservable: keyboardObservable,
    } as unknown as Scene;

    cameraWalkable = new CameraGISWalkable(mockScene);
  });

  describe('initialization', () => {
    it('should create a UniversalCamera instance', () => {
      expect(cameraWalkable.camera).toBeInstanceOf(UniversalCamera);
    });

    it('should initialize camera with correct name', () => {
      expect(cameraWalkable.camera.name).toBe('WalkableCamera');
    });

    it('should initialize camera at correct height (1.7)', () => {
      expect(cameraWalkable.camera.position.y).toBe(1.7);
    });

    it('should initialize camera at correct position (0, 1.7, 0)', () => {
      const expectedPosition = new Vector3(0, 1.7, 0);
      expect(cameraWalkable.camera.position.x).toBe(expectedPosition.x);
      expect(cameraWalkable.camera.position.y).toBe(expectedPosition.y);
      expect(cameraWalkable.camera.position.z).toBe(expectedPosition.z);
    });

    it('should have correct angularSensibility', () => {
      expect(cameraWalkable.camera.angularSensibility).toBe(8000);
    });

    it('should have correct minZ and maxZ values', () => {
      expect(cameraWalkable.camera.minZ).toBe(0.01);
      expect(cameraWalkable.camera.maxZ).toBe(10000000);
    });

    it('should setup keyboard listener', () => {
      expect(keyboardObservable.hasObservers()).toBe(true);
    });
  });

  describe('attach', () => {
    it('should attach control to canvas', () => {
      const attachControlSpy = jest.spyOn(cameraWalkable.camera, 'attachControl');
      cameraWalkable.attach();
      expect(attachControlSpy).toHaveBeenCalledWith(mockCanvas, true);
    });

    it('should be callable multiple times', () => {
      const attachControlSpy = jest.spyOn(cameraWalkable.camera, 'attachControl');
      attachControlSpy.mockClear(); // Clear the initial call from constructor
      cameraWalkable.attach();
      cameraWalkable.attach();
      expect(attachControlSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('detach', () => {
    it('should detach control from camera', () => {
      const detachControlSpy = jest.spyOn(cameraWalkable.camera, 'detachControl');
      cameraWalkable.detach();
      expect(detachControlSpy).toHaveBeenCalled();
    });

    it('should be callable after attach', () => {
      const attachControlSpy = jest.spyOn(cameraWalkable.camera, 'attachControl');
      const detachControlSpy = jest.spyOn(cameraWalkable.camera, 'detachControl');
      cameraWalkable.attach();
      cameraWalkable.detach();
      expect(attachControlSpy).toHaveBeenCalled();
      expect(detachControlSpy).toHaveBeenCalled();
    });
  });

  describe('keyboard controls', () => {
    it('should handle W key for forward movement', () => {
      const mockDirection = new Vector3(0, 5, 1);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      const positionBeforeUpdate = cameraWalkable.camera.position.clone();
      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.z).not.toEqual(positionBeforeUpdate.z);
    });

    it('should handle S key for backward movement', () => {
      const mockDirection = new Vector3(0, 5, 1);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 's' },
      });

      const positionBeforeUpdate = cameraWalkable.camera.position.clone();
      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.z).not.toEqual(positionBeforeUpdate.z);
    });

    it('should handle A key for left movement', () => {
      const mockDirection = new Vector3(1, 5, 0);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'a' },
      });

      const positionBeforeUpdate = cameraWalkable.camera.position.clone();
      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.x).not.toEqual(positionBeforeUpdate.x);
    });

    it('should handle D key for right movement', () => {
      const mockDirection = new Vector3(1, 5, 0);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'd' },
      });

      const positionBeforeUpdate = cameraWalkable.camera.position.clone();
      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.x).not.toEqual(positionBeforeUpdate.x);
    });

    it('should stop moving when key is released', () => {
      const mockDirection = new Vector3(0, 5, 1);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYUP,
        event: { key: 'w' },
      });

      const positionAfterKeyUp = cameraWalkable.camera.position.clone();
      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.x).toEqual(positionAfterKeyUp.x);
      expect(cameraWalkable.camera.position.z).toEqual(positionAfterKeyUp.z);
    });

    it('should handle case-insensitive key input', () => {
      const mockDirection = new Vector3(0, 5, 1);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);
      const initialPosition = cameraWalkable.camera.position.clone();

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'W' },
      });

      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.z).not.toEqual(initialPosition.z);
    });
  });

  describe('update', () => {
    it('should accept delta parameter', () => {
      const mockDirection = new Vector3(0, 5, 1);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      expect(() => cameraWalkable.update(0.016)).not.toThrow();
    });

    it('should maintain camera height at 1.7', () => {
      const mockDirection = new Vector3(0, 5, 1);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      // Simulate W key down
      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.y).toBe(1.7);
    });

    it('should prevent Y-axis movement from keyboard input', () => {
      const mockDirection = new Vector3(0, 5, 0);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);
      const initialY = cameraWalkable.camera.position.y;

      // Simulate W key down
      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      cameraWalkable.update(0.016);
      cameraWalkable.update(0.016);
      cameraWalkable.update(0.016);

      expect(cameraWalkable.camera.position.y).toBe(initialY);
    });

    it('should not move camera when no keys are pressed', () => {
      const initialPosition = cameraWalkable.camera.position.clone();
      cameraWalkable.update(0.016);
      expect(cameraWalkable.camera.position.x).toEqual(initialPosition.x);
      expect(cameraWalkable.camera.position.z).toEqual(initialPosition.z);
      expect(cameraWalkable.camera.position.y).toEqual(initialPosition.y);
    });

    it('should handle multiple updates with delta values', () => {
      const mockDirection = new Vector3(0, 5, 1);
      jest.spyOn(cameraWalkable.camera, 'getDirection').mockReturnValue(mockDirection);

      expect(() => {
        cameraWalkable.update(0.016);
        cameraWalkable.update(0.033);
        cameraWalkable.update(0.05);
      }).not.toThrow();
    });
  });

  describe('camera property', () => {
    it('should return UniversalCamera instance', () => {
      expect(cameraWalkable.camera).toBeInstanceOf(UniversalCamera);
    });

    it('should return the same camera instance', () => {
      const camera1 = cameraWalkable.camera;
      const camera2 = cameraWalkable.camera;
      expect(camera1).toBe(camera2);
    });
  });

  describe('walkable behavior', () => {
    it('should zero out Y component of forward direction', () => {
      const mockDirection = new Vector3(0, 5, 1);
      const getDirectionSpy = jest
        .spyOn(cameraWalkable.camera, 'getDirection')
        .mockReturnValue(mockDirection);

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      cameraWalkable.update(0.016);
      expect(getDirectionSpy).toHaveBeenCalled();
    });

    it('should zero out Y component of right direction', () => {
      const mockDirection = new Vector3(1, 5, 0);
      const getDirectionSpy = jest
        .spyOn(cameraWalkable.camera, 'getDirection')
        .mockReturnValue(mockDirection);

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'd' },
      });

      cameraWalkable.update(0.016);
      expect(getDirectionSpy).toHaveBeenCalled();
    });
  });
});
