// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Scene, TransformNode, Vector3, Observer } from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import ARPhysicalMovementAmplifier from '../../../../../src/xr/core/ar/ARPhysicalMovementAmplifier';
import type CullingManager from '../../../../../src/xr/core/performance/CullingManager';

describe('ARPhysicalMovementAmplifier', () => {
  let mockScene: Scene;
  let mockContentRoot: TransformNode;
  let mockCullingManager: CullingManager;
  let mockGetXRHelper: jest.Mock;
  let mockGetXRMode: jest.Mock;
  let mockIsPlacementDone: jest.Mock;
  let mockGetMultiplier: jest.Mock;
  let amplifier: ARPhysicalMovementAmplifier;
  let beforeRenderCallback: ((eventData: Scene) => void) | null;

  beforeEach(() => {
    jest.clearAllMocks();
    beforeRenderCallback = null;

    mockScene = {
      onBeforeRenderObservable: {
        add: jest.fn((callback) => {
          beforeRenderCallback = callback;
          return {} as Observer<Scene>;
        }),
        remove: jest.fn(),
      },
    } as unknown as Scene;

    mockContentRoot = {
      position: new Vector3(0, 0, 0),
    } as TransformNode;

    mockCullingManager = {
      translateCullingCenters: jest.fn(),
    } as unknown as CullingManager;

    mockGetXRHelper = jest.fn();
    mockGetXRMode = jest.fn();
    mockIsPlacementDone = jest.fn();
    mockGetMultiplier = jest.fn();

    amplifier = new ARPhysicalMovementAmplifier({
      scene: mockScene,
      contentRoot: mockContentRoot,
      cullingManager: mockCullingManager,
      getXRHelper: mockGetXRHelper,
      getXRMode: mockGetXRMode,
      isPlacementDone: mockIsPlacementDone,
      getMultiplier: mockGetMultiplier,
      minMeters: 0.01,
    });
  });

  describe('constructor', () => {
    it('should initialize with provided options', () => {
      expect(amplifier).toBeDefined();
    });

    it('should accept custom minMeters value', () => {
      const customAmplifier = new ARPhysicalMovementAmplifier({
        scene: mockScene,
        contentRoot: mockContentRoot,
        cullingManager: mockCullingManager,
        getXRHelper: mockGetXRHelper,
        getXRMode: mockGetXRMode,
        isPlacementDone: mockIsPlacementDone,
        getMultiplier: mockGetMultiplier,
        minMeters: 0.05,
      });

      expect(customAmplifier).toBeDefined();
    });
  });

  describe('enable', () => {
    it('should register onBeforeRenderObservable observer', () => {
      amplifier.enable();

      expect(mockScene.onBeforeRenderObservable.add).toHaveBeenCalled();
    });

    it('should not register multiple observers if called multiple times', () => {
      amplifier.enable();
      amplifier.enable();

      expect(mockScene.onBeforeRenderObservable.add).toHaveBeenCalledTimes(1);
    });

    it('should reset lastXRCameraPos when enabled', () => {
      amplifier.enable();
      expect(beforeRenderCallback).not.toBeNull();
    });
  });

  describe('disable', () => {
    it('should remove observer when disabled', () => {
      amplifier.enable();
      amplifier.disable();

      expect(mockScene.onBeforeRenderObservable.remove).toHaveBeenCalled();
    });

    it('should not throw error when disabling without enabling', () => {
      expect(() => amplifier.disable()).not.toThrow();
    });

    it('should allow re-enabling after disable', () => {
      amplifier.enable();
      amplifier.disable();
      amplifier.enable();

      expect(mockScene.onBeforeRenderObservable.add).toHaveBeenCalledTimes(2);
    });
  });

  describe('movement amplification logic', () => {
    let mockXRHelper: WebXRDefaultExperience;
    let mockCamera: { position: Vector3; globalPosition: Vector3 | null };

    beforeEach(() => {
      mockCamera = {
        position: new Vector3(0, 0, 0),
        globalPosition: new Vector3(0, 0, 0),
      };

      mockXRHelper = {
        input: {
          xrCamera: mockCamera,
        },
        baseExperience: {
          camera: mockCamera,
          sessionManager: {
            session: {},
          },
        },
      } as unknown as WebXRDefaultExperience;

      mockGetXRHelper.mockReturnValue(mockXRHelper);
      mockGetXRMode.mockReturnValue('ar');
      mockIsPlacementDone.mockReturnValue(true);
      mockGetMultiplier.mockReturnValue(2);
    });

    it('should not amplify movement if not in AR mode', () => {
      mockGetXRMode.mockReturnValue('vr');
      amplifier.enable();

      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });

    it('should not amplify movement if XR session is not active', () => {
      mockGetXRHelper.mockReturnValue(null);
      amplifier.enable();

      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });

    it('should not amplify movement if placement is not done', () => {
      mockIsPlacementDone.mockReturnValue(false);
      amplifier.enable();

      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });

    it('should store initial camera position on first render', () => {
      amplifier.enable();
      mockCamera.globalPosition = new Vector3(1, 0, 1);

      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });

    it('should amplify movement when camera moves', () => {
      amplifier.enable();
      mockCamera.globalPosition = new Vector3(0, 0, 0);

      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(1, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).toHaveBeenCalled();
    });

    it('should not amplify movement below minMeters threshold', () => {
      const tinyAmplifier = new ARPhysicalMovementAmplifier({
        scene: mockScene,
        contentRoot: mockContentRoot,
        cullingManager: mockCullingManager,
        getXRHelper: mockGetXRHelper,
        getXRMode: mockGetXRMode,
        isPlacementDone: mockIsPlacementDone,
        getMultiplier: mockGetMultiplier,
        minMeters: 10,
      });

      tinyAmplifier.enable();
      mockCamera.globalPosition = new Vector3(0, 0, 0);
      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(0.001, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });

    it('should not amplify movement if multiplier is 1', () => {
      mockGetMultiplier.mockReturnValue(1);
      amplifier.enable();
      mockCamera.globalPosition = new Vector3(0, 0, 0);

      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(1, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });

    it('should ignore Y-axis movement', () => {
      amplifier.enable();
      mockCamera.globalPosition = new Vector3(0, 0, 0);

      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(0, 10, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });

    it('should update content root position correctly', () => {
      mockGetMultiplier.mockReturnValue(2);
      amplifier.enable();
      mockCamera.globalPosition = new Vector3(0, 0, 0);
      mockContentRoot.position = new Vector3(0, 0, 0);

      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(1, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockContentRoot.position.x).toBe(-1);
    });

    it('should translate culling centers with correct offset', () => {
      mockGetMultiplier.mockReturnValue(2);
      amplifier.enable();
      mockCamera.globalPosition = new Vector3(0, 0, 0);

      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(2, 0, 2);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).toHaveBeenCalled();
      const callArgs = (mockCullingManager.translateCullingCenters as jest.Mock).mock.calls[0][0];
      expect(callArgs.x).toBeCloseTo(-2, 5);
      expect(callArgs.z).toBeCloseTo(-2, 5);
    });

    it('should handle different multiplier values', () => {
      mockGetMultiplier.mockReturnValue(3);
      amplifier.enable();
      mockCamera.globalPosition = new Vector3(0, 0, 0);
      mockContentRoot.position = new Vector3(0, 0, 0);

      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(1, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockContentRoot.position.x).toBe(-2);
    });

    it('should use xrCamera position from input if available', () => {
      const customCamera = {
        position: new Vector3(5, 0, 5),
        globalPosition: new Vector3(5, 0, 5),
      };
      const customHelper = {
        input: { xrCamera: customCamera },
        baseExperience: {
          camera: customCamera,
          sessionManager: { session: {} },
        },
      } as unknown as WebXRDefaultExperience;
      mockGetXRHelper.mockReturnValue(customHelper);
      amplifier.enable();

      beforeRenderCallback?.(mockScene);

      customCamera.globalPosition = new Vector3(6, 0, 5);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).toHaveBeenCalled();
    });

    it('should fallback to position if globalPosition is not available', () => {
      mockCamera.globalPosition = null;
      mockCamera.position = new Vector3(0, 0, 0);
      amplifier.enable();

      beforeRenderCallback?.(mockScene);

      mockCamera.position = new Vector3(1, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('should handle missing camera gracefully', () => {
      mockGetXRHelper.mockReturnValue({
        input: null,
        baseExperience: {
          camera: null,
          sessionManager: { session: {} },
        },
      });
      mockGetXRMode.mockReturnValue('ar');
      mockIsPlacementDone.mockReturnValue(true);

      amplifier.enable();

      expect(() => beforeRenderCallback?.(mockScene)).not.toThrow();
    });

    it('should handle consecutive movements correctly', () => {
      const mockCamera = {
        globalPosition: new Vector3(0, 0, 0),
      };

      mockGetXRHelper.mockReturnValue({
        input: { xrCamera: mockCamera },
        baseExperience: {
          camera: mockCamera,
          sessionManager: { session: {} },
        },
      });
      mockGetXRMode.mockReturnValue('ar');
      mockIsPlacementDone.mockReturnValue(true);
      mockGetMultiplier.mockReturnValue(2);

      amplifier.enable();
      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(1, 0, 0);
      beforeRenderCallback?.(mockScene);

      mockCamera.globalPosition = new Vector3(2, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).toHaveBeenCalledTimes(2);
    });

    it('should handle mode changes during runtime', () => {
      const mockCamera = {
        globalPosition: new Vector3(0, 0, 0),
      };

      mockGetXRHelper.mockReturnValue({
        input: { xrCamera: mockCamera },
        baseExperience: {
          camera: mockCamera,
          sessionManager: { session: {} },
        },
      });
      mockGetXRMode.mockReturnValue('ar');
      mockIsPlacementDone.mockReturnValue(true);
      mockGetMultiplier.mockReturnValue(2);

      amplifier.enable();
      beforeRenderCallback?.(mockScene);

      mockGetXRMode.mockReturnValue('vr');
      mockCamera.globalPosition = new Vector3(1, 0, 0);
      beforeRenderCallback?.(mockScene);

      expect(mockCullingManager.translateCullingCenters).not.toHaveBeenCalled();
    });
  });
});
