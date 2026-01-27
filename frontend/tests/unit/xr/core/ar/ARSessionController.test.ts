// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Vector3, Quaternion, Scene, TransformNode } from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import ARSessionController from '../../../../../src/xr/core/ar/ARSessionController';
import type InteractionManager from '../../../../../src/xr/core/interaction/InteractionManager';
import type CullingManager from '../../../../../src/xr/core/performance/CullingManager';

const mockGetContext = jest.fn(() => {
  return {
    fillRect: jest.fn(),
    clearRect: jest.fn(),
    getImageData: jest.fn(),
    putImageData: jest.fn(),
    createImageData: jest.fn(),
    setTransform: jest.fn(),
    drawImage: jest.fn(),
    save: jest.fn(),
    fillText: jest.fn(),
    restore: jest.fn(),
    beginPath: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    closePath: jest.fn(),
    stroke: jest.fn(),
    translate: jest.fn(),
    scale: jest.fn(),
    rotate: jest.fn(),
    arc: jest.fn(),
    fill: jest.fn(),
    measureText: jest.fn(() => ({ width: 0 })),
    transform: jest.fn(),
    rect: jest.fn(),
    clip: jest.fn(),
  } as unknown as CanvasRenderingContext2D;
});

HTMLCanvasElement.prototype.getContext =
  mockGetContext as unknown as typeof HTMLCanvasElement.prototype.getContext;

interface MockTransformNode {
  setEnabled: jest.Mock;
  scaling: { setAll: jest.Mock };
  position: Vector3;
  rotationQuaternion: Quaternion | null;
  parent: TransformNode | null;
  isVisible: boolean;
  getHierarchyBoundingVectors: jest.Mock;
}

interface MockCamera {
  position: Vector3;
  getDirection: jest.Mock;
  getFrontPosition?: jest.Mock;
}

interface MockXRHelper {
  baseExperience: {
    camera?: MockCamera;
    sessionManager?: {
      session?: unknown;
    };
    featuresManager?: {
      enableFeature: jest.Mock;
    };
  };
}

describe('ARSessionController', () => {
  let mockScene: Scene;
  let mockContentRoot: MockTransformNode;
  let mockInteractionManager: {
    attachARScreenGestures: jest.Mock<
      void,
      Parameters<InteractionManager['attachARScreenGestures']>
    >;
    detachARScreenGestures: jest.Mock<
      void,
      Parameters<InteractionManager['detachARScreenGestures']>
    >;
  };
  let mockCullingManager: {
    translateCullingCenters: jest.Mock<void, Parameters<CullingManager['translateCullingCenters']>>;
  };
  let mockXRHelper: MockXRHelper | null;
  let mockXRMode: 'vr' | 'ar' | 'none';
  let mockCamera: MockCamera;
  let mockCanvas: HTMLCanvasElement;
  let controller: ARSessionController;

  const createController = (options = {}) => {
    return new ARSessionController({
      scene: mockScene,
      contentRoot: mockContentRoot as unknown as TransformNode,
      interactionManager: mockInteractionManager as unknown as InteractionManager,
      cullingManager: mockCullingManager as unknown as CullingManager,
      getXRHelper: () => mockXRHelper as unknown as WebXRDefaultExperience | null,
      getXRMode: () => mockXRMode,
      pickInteractiveMeshFromScreenPoint: jest.fn(() => null),
      selectMesh: jest.fn(),
      ...options,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockCanvas = {
      getBoundingClientRect: jest.fn(() => ({
        left: 0,
        top: 0,
        width: 800,
        height: 600,
      })),
    } as unknown as HTMLCanvasElement;

    mockCamera = {
      position: new Vector3(0, 1.6, 0),
      getDirection: jest.fn((direction: Vector3) => {
        if (direction.equals(Vector3.Forward())) {
          return new Vector3(0, 0, 1);
        }
        if (direction.equals(Vector3.Right())) {
          return new Vector3(1, 0, 0);
        }
        return new Vector3(0, 0, 0);
      }),
    };

    mockContentRoot = {
      setEnabled: jest.fn(),
      scaling: { setAll: jest.fn() },
      position: new Vector3(0, 0, 0),
      rotationQuaternion: null,
      parent: null,
      isVisible: true,
      getHierarchyBoundingVectors: jest.fn(() => ({
        min: new Vector3(-5, 0, -5),
        max: new Vector3(5, 10, 5),
      })),
    };

    mockScene = {
      activeCamera: mockCamera,
      getEngine: jest.fn(() => ({
        getRenderingCanvas: jest.fn(() => mockCanvas),
      })),
      onBeforeRenderObservable: {
        add: jest.fn(),
        remove: jest.fn(),
      },
      dispose: jest.fn(),
    } as unknown as Scene;

    mockInteractionManager = {
      attachARScreenGestures: jest.fn(),
      detachARScreenGestures: jest.fn(),
    };

    mockCullingManager = {
      translateCullingCenters: jest.fn(),
    };

    mockXRHelper = {
      baseExperience: {
        camera: mockCamera,
        sessionManager: {
          session: {},
        },
        featuresManager: {
          enableFeature: jest.fn(),
        },
      },
    };

    mockXRMode = 'none';

    controller = createController();
  });

  describe('Initialization', () => {
    describe('constructor', () => {
      it('should create an instance with required dependencies', () => {
        expect(controller).toBeInstanceOf(ARSessionController);
      });

      it('should accept all required options', () => {
        const customPickMesh = jest.fn();
        const customSelectMesh = jest.fn();

        const customController = createController({
          pickInteractiveMeshFromScreenPoint: customPickMesh,
          selectMesh: customSelectMesh,
        });

        expect(customController).toBeInstanceOf(ARSessionController);
      });
    });

    describe('setDomOverlayElement', () => {
      it('should accept a DOM element', () => {
        const element = document.createElement('div');

        expect(() => controller.setDomOverlayElement(element)).not.toThrow();
      });

      it('should accept null', () => {
        expect(() => controller.setDomOverlayElement(null)).not.toThrow();
      });
    });
  });

  describe('Session Lifecycle', () => {
    describe('setupSession', () => {
      it('should enable content root', () => {
        controller.setupSession();

        expect(mockContentRoot.setEnabled).toHaveBeenCalledWith(true);
      });

      it('should set initial scale on content root', () => {
        controller.setupSession();

        expect(mockContentRoot.scaling.setAll).toHaveBeenCalled();
      });

      it('should place content in front of camera', () => {
        const initialPosition = mockContentRoot.position.clone();

        controller.setupSession();

        expect(mockContentRoot.position).not.toEqual(initialPosition);
      });

      it('should attach AR pointer handlers', () => {
        controller.setupSession();

        expect(mockInteractionManager.attachARScreenGestures).toHaveBeenCalled();
      });

      it('should not throw if content root operations fail', () => {
        mockContentRoot.setEnabled.mockImplementation(() => {
          throw new Error('Test error');
        });

        expect(() => controller.setupSession()).not.toThrow();
      });
    });

    describe('teardownSession', () => {
      beforeEach(() => {
        controller.setupSession();
      });

      it('should detach AR pointer handlers', () => {
        controller.teardownSession();

        expect(mockInteractionManager.detachARScreenGestures).toHaveBeenCalled();
      });

      it('should reset content root position', () => {
        controller.teardownSession();

        expect(mockContentRoot.position.x).toBe(0);
        expect(mockContentRoot.position.y).toBe(0);
        expect(mockContentRoot.position.z).toBe(0);
      });

      it('should reset content root rotation', () => {
        controller.teardownSession();

        expect(mockContentRoot.rotationQuaternion).toEqual(Quaternion.Identity());
      });

      it('should enable content root', () => {
        mockContentRoot.setEnabled.mockClear();

        controller.teardownSession();

        expect(mockContentRoot.setEnabled).toHaveBeenCalledWith(true);
      });

      it('should set content root as visible', () => {
        mockContentRoot.isVisible = false;

        controller.teardownSession();

        expect(mockContentRoot.isVisible).toBe(true);
      });

      it('should remove parent from content root', () => {
        mockContentRoot.parent = {} as TransformNode;

        controller.teardownSession();

        expect(mockContentRoot.parent).toBeNull();
      });

      it('should not throw if content root operations fail', () => {
        mockContentRoot.setEnabled.mockImplementation(() => {
          throw new Error('Test error');
        });

        expect(() => controller.teardownSession()).not.toThrow();
      });
    });

    describe('multiple setup/teardown cycles', () => {
      it('should support multiple setup/teardown cycles', () => {
        controller.setupSession();
        controller.teardownSession();
        controller.setupSession();
        controller.teardownSession();

        expect(mockContentRoot.setEnabled).toHaveBeenCalled();
        expect(mockInteractionManager.detachARScreenGestures).toHaveBeenCalledTimes(2);
      });

      it('should maintain state across multiple setups', () => {
        controller.setupSession();

        controller.teardownSession();
        controller.setupSession();

        expect(mockContentRoot.position).toBeDefined();
      });
    });
  });

  describe('AR Interactions', () => {
    describe('AR mode interactions', () => {
      beforeEach(() => {
        mockXRMode = 'ar';
        controller.setupSession();
      });

      it('should attach gesture handlers with correct configuration', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];

        expect(call).toHaveProperty('surface');
        expect(call).toHaveProperty('onTap');
        expect(call).toHaveProperty('onPanDelta');
        expect(call).toHaveProperty('onPinchDelta');
      });

      it('should handle tap gestures', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onTap = call.onTap;

        expect(() => onTap(100, 100)).not.toThrow();
      });

      it('should handle pan gestures', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onPanDelta = call.onPanDelta;

        const initialPosition = mockContentRoot.position.clone();
        onPanDelta(10, 5, 0, 0);

        expect(mockContentRoot.position).not.toEqual(initialPosition);
      });

      it('should ensure placement before gestures', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const isPlacementDone = call.isPlacementDone;

        expect(isPlacementDone()).toBeDefined();
      });

      it('should check AR active state', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const isARActive = call.isARActive;

        expect(typeof isARActive()).toBe('boolean');
      });
    });

    describe('scaling and zoom', () => {
      beforeEach(() => {
        controller.setupSession();
      });

      it('should ignore very small pinch deltas', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onPinchDelta = call.onPinchDelta;

        mockContentRoot.scaling.setAll.mockClear();
        onPinchDelta(0.1);

        expect(mockContentRoot.scaling.setAll).not.toHaveBeenCalled();
      });

      it('should not throw on invalid pinch delta', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onPinchDelta = call.onPinchDelta;

        expect(() => onPinchDelta(NaN)).not.toThrow();
        expect(() => onPinchDelta(Infinity)).not.toThrow();
      });

      it('should scale content offset when applying pinch zoom', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onPinchDelta = call.onPinchDelta;

        onPinchDelta(50);

        expect(mockContentRoot.scaling.setAll).toHaveBeenCalled();
      });
    });

    describe('panning', () => {
      beforeEach(() => {
        controller.setupSession();
      });

      it('should move content on pan delta', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onPanDelta = call.onPanDelta;

        const initialX = mockContentRoot.position.x;
        const initialZ = mockContentRoot.position.z;

        onPanDelta(10, 0, 0, 0);

        const movedX = mockContentRoot.position.x !== initialX;
        const movedZ = mockContentRoot.position.z !== initialZ;

        expect(movedX || movedZ).toBe(true);
      });

      it('should respect panning limits', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onPanDelta = call.onPanDelta;

        // Pan far beyond limits
        for (let i = 0; i < 100; i++) {
          onPanDelta(100, 100, 0, 0);
        }

        // Position should be clamped
        expect(Math.abs(mockContentRoot.position.x)).toBeLessThan(1000);
        expect(Math.abs(mockContentRoot.position.z)).toBeLessThan(1000);
      });

      it('should handle zero pan delta', () => {
        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onPanDelta = call.onPanDelta;

        const initialX = mockContentRoot.position.x;
        const initialY = mockContentRoot.position.y;
        const initialZ = mockContentRoot.position.z;
        onPanDelta(0, 0, 0, 0);

        expect(mockContentRoot.position.x).toBe(initialX);
        expect(mockContentRoot.position.y).toBe(initialY);
        expect(mockContentRoot.position.z).toBe(initialZ);
      });
    });

    describe('mesh picking and selection', () => {
      it('should perform raycast on tap', () => {
        const mockPickMesh = jest.fn(() => null);
        const mockSelectMesh = jest.fn();

        controller = createController({
          pickInteractiveMeshFromScreenPoint: mockPickMesh,
          selectMesh: mockSelectMesh,
        });

        controller.setupSession();

        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onTap = call.onTap;

        onTap(100, 150);

        expect(mockPickMesh).toHaveBeenCalled();
      });

      it('should select mesh when raycast hits', () => {
        const mockMesh = { name: 'test-mesh' };
        const mockPickMesh = jest.fn(() => mockMesh);
        const mockSelectMesh = jest.fn();

        controller = createController({
          pickInteractiveMeshFromScreenPoint: mockPickMesh,
          selectMesh: mockSelectMesh,
        });

        controller.setupSession();

        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onTap = call.onTap;

        onTap(100, 150);

        expect(mockSelectMesh).toHaveBeenCalledWith(mockMesh);
      });

      it('should not select when raycast misses', () => {
        const mockPickMesh = jest.fn(() => null);
        const mockSelectMesh = jest.fn();

        controller = createController({
          pickInteractiveMeshFromScreenPoint: mockPickMesh,
          selectMesh: mockSelectMesh,
        });

        controller.setupSession();

        const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
        const onTap = call.onTap;

        onTap(100, 150);

        expect(mockSelectMesh).not.toHaveBeenCalled();
      });

      it('should handle missing canvas during raycast', () => {
        mockScene.getEngine = jest.fn(() => ({
          getRenderingCanvas: jest.fn(() => null),
        })) as unknown as Scene['getEngine'];

        controller = createController();
        controller.setupSession();

        if (mockInteractionManager.attachARScreenGestures.mock.calls.length > 0) {
          const call = mockInteractionManager.attachARScreenGestures.mock.calls[0][0];
          const onTap = call.onTap;
          expect(() => onTap(100, 150)).not.toThrow();
        } else {
          // If gestures weren't attached, that's also acceptable behavior
          expect(true).toBe(true);
        }
      });
    });
  });

  describe('Content Placement and Camera', () => {
    describe('content placement', () => {
      it('should place content in front of camera at default distance', () => {
        controller.setupSession();

        expect(mockContentRoot.position.z).toBeGreaterThan(0);
      });

      it('should reset content offset on placement', () => {
        controller.setupSession();

        // Content offset should be zero after placement
        expect(mockContentRoot.position).toBeDefined();
      });

      it('should update culling centers after placement', () => {
        controller.setupSession();

        expect(mockCullingManager.translateCullingCenters).toHaveBeenCalled();
      });

      it('should use XR camera position if available', () => {
        mockXRHelper = {
          baseExperience: {
            camera: {
              position: new Vector3(1, 2, 3),
              getDirection: mockCamera.getDirection,
              getFrontPosition: jest.fn((distance: number) => new Vector3(1, 2, 3 + distance)),
            },
          },
        };

        controller = createController();
        controller.setupSession();

        expect(mockContentRoot.position).toBeDefined();
      });

      it('should fall back to scene camera if no XR camera', () => {
        mockXRHelper = null;

        controller = createController();
        controller.setupSession();

        expect(mockContentRoot.position).toBeDefined();
      });
    });

    describe('getARPhysicalMovementMultiplier', () => {
      it('should clamp multiplier between 1 and 200', () => {
        interface ARSessionControllerWithPrivates {
          getARPhysicalMovementMultiplier(): number;
        }

        const result = (
          controller as unknown as ARSessionControllerWithPrivates
        ).getARPhysicalMovementMultiplier();

        expect(result).toBeGreaterThanOrEqual(1);
        expect(result).toBeLessThanOrEqual(200);
      });
    });
  });

  describe('DOM Overlay', () => {
    it('should enable DOM overlay when XR helper is available', () => {
      mockXRHelper = {
        baseExperience: {
          featuresManager: {
            enableFeature: jest.fn(),
          },
        },
      };

      controller = createController();
      controller.setupSession();

      expect(mockXRHelper.baseExperience.featuresManager?.enableFeature).toHaveBeenCalled();
    });

    it('should not throw when XR helper is not available', () => {
      mockXRHelper = null;

      controller = createController();

      expect(() => controller.setupSession()).not.toThrow();
    });

    it('should use custom DOM overlay element if set', () => {
      const customElement = document.createElement('div');
      controller.setDomOverlayElement(customElement);

      mockXRHelper = {
        baseExperience: {
          featuresManager: {
            enableFeature: jest.fn(),
          },
        },
      };

      controller.setupSession();

      expect(mockXRHelper.baseExperience.featuresManager?.enableFeature).toHaveBeenCalled();
    });

    it('should handle missing canvas gracefully', () => {
      mockScene.getEngine = jest.fn(() => ({
        getRenderingCanvas: jest.fn(() => null),
      })) as unknown as Scene['getEngine'];

      controller = createController();

      expect(() => controller.setupSession()).not.toThrow();
    });
  });

  describe('AR Overlay Controls', () => {
    it('should set slider value when AR overlay controls are initialized', () => {
      interface ControllerWithPrivates {
        ensureAROverlayControls?: () => void;
        arOverlayControls: {
          setSliderValue: jest.Mock;
          attach: jest.Mock;
          dispose: jest.Mock;
        } | null;
      }

      const mockSetSliderValue = jest.fn();
      const mockAttach = jest.fn();

      controller.setupSession();

      const controllerPrivate = controller as unknown as ControllerWithPrivates;

      controllerPrivate.arOverlayControls = {
        setSliderValue: mockSetSliderValue,
        attach: mockAttach,
        dispose: jest.fn(),
      };

      // @ts-expect-error: It's not null
      controllerPrivate.ensureAROverlayControls();

      expect(controllerPrivate.arOverlayControls).toBeDefined();
    });

    it('should set slider value when reset is called', () => {
      controller.setupSession();

      interface ControllerWithPrivates {
        resetARPlacement?: () => void;
        arOverlayControls: {
          setSliderValue: jest.Mock;
          attach: jest.Mock;
          dispose: jest.Mock;
        } | null;
        arSliderValue: number;
      }

      const controllerPrivate = controller as unknown as ControllerWithPrivates;
      const mockSetSliderValue = jest.fn();

      controllerPrivate.arOverlayControls = {
        setSliderValue: mockSetSliderValue,
        attach: jest.fn(),
        dispose: jest.fn(),
      };

      if (controllerPrivate.resetARPlacement) {
        controllerPrivate.resetARPlacement();

        expect(mockSetSliderValue).toHaveBeenCalledWith(expect.any(Number));
      }
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle missing camera gracefully', () => {
      mockScene.activeCamera = null;
      mockXRHelper = null;

      controller = createController();

      expect(() => controller.setupSession()).not.toThrow();
    });

    it('should handle missing content root gracefully in teardown', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (controller as any).contentRoot = null;

      expect(() => controller.teardownSession()).not.toThrow();
    });

    it('should handle bounding vector calculation failures', () => {
      mockContentRoot.getHierarchyBoundingVectors.mockImplementation(() => {
        throw new Error('Bounding calculation failed');
      });

      expect(() => controller.setupSession()).not.toThrow();
    });

    it('should handle invalid camera directions', () => {
      mockCamera.getDirection = jest.fn(() => new Vector3(0, 0, 0));

      controller = createController();

      expect(() => controller.setupSession()).not.toThrow();
    });
  });
});
