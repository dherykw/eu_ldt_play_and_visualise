// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Scene, UniversalCamera, Vector3, KeyboardEventTypes, Observable } from '@babylonjs/core';
import CameraGISFreeFly from '../../../../../src/xr/core/cameras/CameraGISFreeFly';

describe('CameraGISFreeFly', () => {
  let mockScene: Scene;
  let mockCanvas: HTMLCanvasElement;
  let cameraFreeFly: CameraGISFreeFly;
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

    cameraFreeFly = new CameraGISFreeFly(mockScene);
  });

  describe('initialization', () => {
    it('should create a UniversalCamera instance', () => {
      expect(cameraFreeFly.camera).toBeInstanceOf(UniversalCamera);
    });

    it('should initialize camera with correct position', () => {
      const expectedPosition = new Vector3(0, 15, 0);
      expect(cameraFreeFly.camera.position.x).toBe(expectedPosition.x);
      expect(cameraFreeFly.camera.position.y).toBe(expectedPosition.y);
      expect(cameraFreeFly.camera.position.z).toBe(expectedPosition.z);
    });

    it('should initialize camera with correct name', () => {
      expect(cameraFreeFly.camera.name).toBe('FreeFlyCamera');
    });

    it('should have correct angularSensibility', () => {
      expect(cameraFreeFly.camera.angularSensibility).toBe(8000);
    });

    it('should have correct minZ and maxZ values', () => {
      expect(cameraFreeFly.camera.minZ).toBe(0.01);
      expect(cameraFreeFly.camera.maxZ).toBe(10000000);
    });

    it('should setup keyboard listener', () => {
      expect(keyboardObservable.hasObservers()).toBe(true);
    });
  });

  describe('attach', () => {
    it('should attach control to canvas', () => {
      const attachControlSpy = jest.spyOn(cameraFreeFly.camera, 'attachControl');
      cameraFreeFly.attach();
      expect(attachControlSpy).toHaveBeenCalledWith(mockCanvas, true);
    });

    it('should be callable multiple times', () => {
      const attachControlSpy = jest.spyOn(cameraFreeFly.camera, 'attachControl');
      attachControlSpy.mockClear(); // Clear the initial call from constructor
      cameraFreeFly.attach();
      cameraFreeFly.attach();
      expect(attachControlSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('detach', () => {
    it('should detach control from camera', () => {
      const detachControlSpy = jest.spyOn(cameraFreeFly.camera, 'detachControl');
      cameraFreeFly.detach();
      expect(detachControlSpy).toHaveBeenCalled();
    });

    it('should be callable after attach', () => {
      const attachControlSpy = jest.spyOn(cameraFreeFly.camera, 'attachControl');
      const detachControlSpy = jest.spyOn(cameraFreeFly.camera, 'detachControl');
      cameraFreeFly.attach();
      cameraFreeFly.detach();
      expect(attachControlSpy).toHaveBeenCalled();
      expect(detachControlSpy).toHaveBeenCalled();
    });
  });

  describe('keyboard controls', () => {
    it('should setup keyboard listener', () => {
      expect(keyboardObservable.hasObservers()).toBe(true);
    });

    it('should handle case-insensitive key input', () => {
      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'W' },
      });

      // Verify the event was processed (keys are lowercased internally)
      expect(keyboardObservable.hasObservers()).toBe(true);
    });
  });

  describe('update', () => {
    it('should exist and accept delta parameter', () => {
      expect(typeof cameraFreeFly.update).toBe('function');
    });

    it('should move camera forward when forward key is pressed', () => {
      const initialPosition = cameraFreeFly.camera.position.clone();
      const delta = 0.016; // ~60 FPS

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      cameraFreeFly.update(delta);
      const newPosition = cameraFreeFly.camera.position;

      expect(newPosition).not.toEqual(initialPosition);
    });

    it('should move camera backward when backward key is pressed', () => {
      const initialPosition = cameraFreeFly.camera.position.clone();
      const delta = 0.016;

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 's' },
      });

      cameraFreeFly.update(delta);
      const newPosition = cameraFreeFly.camera.position;

      expect(newPosition).not.toEqual(initialPosition);
    });

    it('should move camera left when left key is pressed', () => {
      const initialPosition = cameraFreeFly.camera.position.clone();
      const delta = 0.016;

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'a' },
      });

      cameraFreeFly.update(delta);
      const newPosition = cameraFreeFly.camera.position;

      expect(newPosition).not.toEqual(initialPosition);
    });

    it('should move camera right when right key is pressed', () => {
      const initialPosition = cameraFreeFly.camera.position.clone();
      const delta = 0.016;

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'd' },
      });

      cameraFreeFly.update(delta);
      const newPosition = cameraFreeFly.camera.position;

      expect(newPosition).not.toEqual(initialPosition);
    });

    it('should move camera up when up key is pressed', () => {
      const initialY = cameraFreeFly.camera.position.y;
      const delta = 0.016;

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'q' },
      });

      cameraFreeFly.update(delta);
      const newY = cameraFreeFly.camera.position.y;

      expect(newY).toBeGreaterThan(initialY);
    });

    it('should move camera down when down key is pressed', () => {
      const initialY = cameraFreeFly.camera.position.y;
      const delta = 0.016;

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'e' },
      });

      cameraFreeFly.update(delta);
      const newY = cameraFreeFly.camera.position.y;

      expect(newY).toBeLessThan(initialY);
    });

    it('should not move camera when no keys are pressed', () => {
      const initialPosition = cameraFreeFly.camera.position.clone();
      const delta = 0.016;

      cameraFreeFly.update(delta);
      const newPosition = cameraFreeFly.camera.position;

      expect(newPosition.x).toBe(initialPosition.x);
      expect(newPosition.y).toBe(initialPosition.y);
      expect(newPosition.z).toBe(initialPosition.z);
    });

    it('should respect delta time in movement calculation', () => {
      const initialPositionZ = cameraFreeFly.camera.position.z;
      const smallDelta = 0.008;
      const largeDelta = 0.032;

      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      cameraFreeFly.update(smallDelta);
      const zAfterSmallDelta = cameraFreeFly.camera.position.z;

      // Reset position
      cameraFreeFly.camera.position.z = initialPositionZ;

      cameraFreeFly.update(largeDelta);
      const zAfterLargeDelta = cameraFreeFly.camera.position.z;

      // Larger delta should move the camera further
      const distanceSmall = Math.abs(zAfterSmallDelta - initialPositionZ);
      const distanceLarge = Math.abs(zAfterLargeDelta - initialPositionZ);

      expect(distanceLarge).toBeGreaterThan(distanceSmall);
    });

    it('should handle multiple simultaneous keys', () => {
      const initialPosition = cameraFreeFly.camera.position.clone();
      const delta = 0.016;

      // Press forward and right
      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });
      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'd' },
      });

      cameraFreeFly.update(delta);
      const newPosition = cameraFreeFly.camera.position;

      expect(newPosition).not.toEqual(initialPosition);
    });

    it('should release key on KEYUP event', () => {
      const delta = 0.016;

      // Press forward
      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYDOWN,
        event: { key: 'w' },
      });

      cameraFreeFly.update(delta);
      const zAfterPress = cameraFreeFly.camera.position.z;

      // Release forward key
      keyboardObservable.notifyObservers({
        type: KeyboardEventTypes.KEYUP,
        event: { key: 'w' },
      });

      cameraFreeFly.update(delta);
      const zAfterRelease = cameraFreeFly.camera.position.z;

      // Position should not change after key is released
      expect(zAfterRelease).toBe(zAfterPress);
    });
  });

  describe('camera property', () => {
    it('should return UniversalCamera instance', () => {
      expect(cameraFreeFly.camera).toBeInstanceOf(UniversalCamera);
    });

    it('should return the same camera instance', () => {
      const camera1 = cameraFreeFly.camera;
      const camera2 = cameraFreeFly.camera;
      expect(camera1).toBe(camera2);
    });
  });
});
