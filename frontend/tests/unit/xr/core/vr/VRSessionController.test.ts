// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Vector3, Scene } from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import VRSessionController from '../../../../../src/xr/core/vr/VRSessionController';
import type InteractionManager from '../../../../../src/xr/core/interaction/InteractionManager';
import type XRUIPanel from '../../../../../src/xr/core/ui/XRUIPanel';

interface MockCamera {
  position: Vector3;
  getDirection: jest.Mock;
}

interface PickInfo {
  pickedPoint?: Vector3;
}

describe('VRSessionController', () => {
  let controller: VRSessionController;
  let mockScene: Scene;
  let mockInteractionManager: InteractionManager;
  let mockXRHelper: Partial<WebXRDefaultExperience>;
  let mockUIPanel: XRUIPanel;
  let getXRHelperSpy: jest.Mock;
  let getXRModeSpy: jest.Mock;
  let getUIPanelSpy: jest.Mock;
  let mockCamera: MockCamera;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {
      activeCamera: null,
    } as unknown as Scene;

    mockCamera = {
      position: new Vector3(0, 2, 0),
      getDirection: jest.fn().mockReturnValue(new Vector3(0, 0, 1)),
    };

    mockInteractionManager = {
      attachXR: jest.fn(),
    } as unknown as InteractionManager;

    mockUIPanel = {
      updateFromCamera: jest.fn(),
    } as unknown as XRUIPanel;

    mockXRHelper = {
      baseExperience: {
        // @ts-expect-error - Mocking partial camera for testing
        camera: mockCamera,
      },
      teleportation: {
        // @ts-expect-error - Mocking partial observable for testing
        onTargetMeshPositionUpdatedObservable: {
          add: jest.fn(),
        },
      },
    };

    getXRHelperSpy = jest.fn().mockReturnValue(mockXRHelper);
    getXRModeSpy = jest.fn().mockReturnValue('vr');
    getUIPanelSpy = jest.fn().mockReturnValue(mockUIPanel);

    controller = new VRSessionController({
      scene: mockScene,
      interactionManager: mockInteractionManager,
      getXRHelper: getXRHelperSpy,
      getXRMode: getXRModeSpy,
      getUIPanel: getUIPanelSpy,
    });
  });

  describe('constructor', () => {
    it('should initialize with provided options', () => {
      expect(controller).toBeDefined();
    });

    it('should set initial state correctly', () => {
      expect(controller.isInfoOverlayActive()).toBe(false);
    });
  });

  describe('onXRReady', () => {
    it('should attach interaction manager when XR is ready in VR mode', () => {
      controller.onXRReady();

      expect(mockInteractionManager.attachXR).toHaveBeenCalledWith(mockXRHelper);
    });

    it('should not attach interaction manager when XR helper is null', () => {
      getXRHelperSpy.mockReturnValue(null);

      controller.onXRReady();

      expect(mockInteractionManager.attachXR).not.toHaveBeenCalled();
    });

    it('should not attach interaction manager when mode is not VR', () => {
      getXRModeSpy.mockReturnValue('ar');

      controller.onXRReady();

      expect(mockInteractionManager.attachXR).not.toHaveBeenCalled();
    });

    it('should not attach interaction manager when mode is none', () => {
      getXRModeSpy.mockReturnValue('none');

      controller.onXRReady();

      expect(mockInteractionManager.attachXR).not.toHaveBeenCalled();
    });

    it('should register teleportation target observer when teleportation is available', () => {
      controller.onXRReady();

      expect(
        mockXRHelper.teleportation?.onTargetMeshPositionUpdatedObservable.add,
      ).toHaveBeenCalled();
    });

    it('should not throw error when teleportation is not available', () => {
      delete mockXRHelper.teleportation;

      expect(() => controller.onXRReady()).not.toThrow();
    });

    it('should store teleport target when observer is triggered', () => {
      let observerCallback: ((pickInfo: PickInfo) => void) | undefined;

      (
        mockXRHelper.teleportation?.onTargetMeshPositionUpdatedObservable.add as jest.Mock
      ).mockImplementation((callback) => {
        observerCallback = callback;
      });

      controller.onXRReady();

      const mockPickInfo: PickInfo = {
        pickedPoint: new Vector3(10, 0, 20),
      };

      if (observerCallback) {
        observerCallback(mockPickInfo);
      }

      const teleported = controller.teleportToLastTarget();
      expect(teleported).toBe(true);
    });

    it('should not store teleport target when pickInfo has no pickedPoint', () => {
      let observerCallback: ((pickInfo: PickInfo) => void) | undefined;

      (
        mockXRHelper.teleportation?.onTargetMeshPositionUpdatedObservable.add as jest.Mock
      ).mockImplementation((callback) => {
        observerCallback = callback;
      });

      controller.onXRReady();

      if (observerCallback) {
        observerCallback({});
      }

      const teleported = controller.teleportToLastTarget();
      expect(teleported).toBe(false);
    });
  });

  describe('updateUIPanel', () => {
    it('should update UI panel with camera position and forward direction', () => {
      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).toHaveBeenCalledWith(
        mockCamera.position,
        expect.any(Vector3),
      );
    });

    it('should not update panel when mode is not VR', () => {
      getXRModeSpy.mockReturnValue('ar');

      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).not.toHaveBeenCalled();
    });

    it('should not update panel when panel is null', () => {
      getUIPanelSpy.mockReturnValue(null);

      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).not.toHaveBeenCalled();
    });

    it('should use XR camera when available', () => {
      const xrCamera: MockCamera = {
        position: new Vector3(5, 3, 10),
        getDirection: jest.fn().mockReturnValue(new Vector3(1, 0, 0)),
      };

      if (mockXRHelper.baseExperience) {
        // @ts-expect-error - Assigning mock camera for testing
        mockXRHelper.baseExperience.camera = xrCamera;
      }

      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).toHaveBeenCalledWith(
        xrCamera.position,
        expect.any(Vector3),
      );
    });

    it('should use scene active camera as fallback', () => {
      getXRHelperSpy.mockReturnValue(null);
      // @ts-expect-error - Assigning mock camera for testing
      mockScene.activeCamera = mockCamera;

      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).toHaveBeenCalledWith(
        mockCamera.position,
        expect.any(Vector3),
      );
    });

    it('should not update when camera has no position', () => {
      // @ts-expect-error - Testing null position
      mockCamera.position = null;

      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).not.toHaveBeenCalled();
    });

    it('should not update when camera has no getDirection method', () => {
      // @ts-expect-error - Testing null getDirection
      mockCamera.getDirection = null;

      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).not.toHaveBeenCalled();
    });
  });

  describe('teleportToLastTarget', () => {
    beforeEach(() => {
      // Setup teleportation observer and trigger it to store a target
      let observerCallback: ((pickInfo: PickInfo) => void) | undefined;

      (
        mockXRHelper.teleportation?.onTargetMeshPositionUpdatedObservable.add as jest.Mock
      ).mockImplementation((callback) => {
        observerCallback = callback;
      });

      controller.onXRReady();

      const mockPickInfo: PickInfo = {
        pickedPoint: new Vector3(15, 0, 25),
      };

      if (observerCallback) {
        observerCallback(mockPickInfo);
      }
    });

    it('should teleport to last target position', () => {
      const originalY = mockCamera.position.y;

      const result = controller.teleportToLastTarget();

      expect(result).toBe(true);
      expect(mockCamera.position.x).toBe(15);
      expect(mockCamera.position.y).toBe(originalY);
      expect(mockCamera.position.z).toBe(25);
    });

    it('should preserve Y position when teleporting', () => {
      const originalY = mockCamera.position.y;

      controller.teleportToLastTarget();

      expect(mockCamera.position.y).toBe(originalY);
    });

    it('should return false when mode is not VR', () => {
      getXRModeSpy.mockReturnValue('ar');

      const result = controller.teleportToLastTarget();

      expect(result).toBe(false);
    });

    it('should return false when XR helper is null', () => {
      getXRHelperSpy.mockReturnValue(null);

      const result = controller.teleportToLastTarget();

      expect(result).toBe(false);
    });

    it('should return false when no camera is available', () => {
      if (mockXRHelper.baseExperience) {
        // @ts-expect-error - Testing null camera
        mockXRHelper.baseExperience.camera = null;
      }

      const result = controller.teleportToLastTarget();

      expect(result).toBe(false);
    });

    it('should return false when no teleport target has been set', () => {
      const newController = new VRSessionController({
        scene: mockScene,
        interactionManager: mockInteractionManager,
        getXRHelper: getXRHelperSpy,
        getXRMode: getXRModeSpy,
        getUIPanel: getUIPanelSpy,
      });

      const result = newController.teleportToLastTarget();

      expect(result).toBe(false);
    });
  });

  describe('toggleInfoOverlay', () => {
    it('should toggle info overlay from false to true', () => {
      const result = controller.toggleInfoOverlay();

      expect(result).toBe(true);
      expect(controller.isInfoOverlayActive()).toBe(true);
    });

    it('should toggle info overlay from true to false', () => {
      controller.toggleInfoOverlay();
      const result = controller.toggleInfoOverlay();

      expect(result).toBe(false);
      expect(controller.isInfoOverlayActive()).toBe(false);
    });

    it('should toggle correctly multiple times', () => {
      expect(controller.toggleInfoOverlay()).toBe(true);
      expect(controller.toggleInfoOverlay()).toBe(false);
      expect(controller.toggleInfoOverlay()).toBe(true);
      expect(controller.toggleInfoOverlay()).toBe(false);
    });
  });

  describe('isInfoOverlayActive', () => {
    it('should return false initially', () => {
      expect(controller.isInfoOverlayActive()).toBe(false);
    });

    it('should return true after toggling once', () => {
      controller.toggleInfoOverlay();

      expect(controller.isInfoOverlayActive()).toBe(true);
    });

    it('should return current state correctly', () => {
      expect(controller.isInfoOverlayActive()).toBe(false);

      controller.toggleInfoOverlay();
      expect(controller.isInfoOverlayActive()).toBe(true);

      controller.toggleInfoOverlay();
      expect(controller.isInfoOverlayActive()).toBe(false);
    });
  });

  describe('edge cases and integration', () => {
    it('should handle XR helper becoming null after initialization', () => {
      controller.onXRReady();
      getXRHelperSpy.mockReturnValue(null);

      expect(() => controller.updateUIPanel()).not.toThrow();
      expect(() => controller.teleportToLastTarget()).not.toThrow();
    });

    it('should handle mode switching', () => {
      getXRModeSpy.mockReturnValue('vr');
      controller.onXRReady();

      getXRModeSpy.mockReturnValue('ar');
      controller.updateUIPanel();

      expect(mockUIPanel.updateFromCamera).not.toHaveBeenCalled();
    });

    it('should work with teleport after multiple position updates', () => {
      let observerCallback: ((pickInfo: PickInfo) => void) | undefined;

      (
        mockXRHelper.teleportation?.onTargetMeshPositionUpdatedObservable.add as jest.Mock
      ).mockImplementation((callback) => {
        observerCallback = callback;
      });

      controller.onXRReady();

      if (observerCallback) {
        observerCallback({ pickedPoint: new Vector3(10, 0, 10) });
        observerCallback({ pickedPoint: new Vector3(20, 0, 20) });
        observerCallback({ pickedPoint: new Vector3(30, 0, 30) });
      }

      controller.teleportToLastTarget();

      expect(mockCamera.position.x).toBe(30);
      expect(mockCamera.position.z).toBe(30);
    });
  });
});
