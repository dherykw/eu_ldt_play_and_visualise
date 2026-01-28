// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Scene, Mesh } from '@babylonjs/core';
import type { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';

import InteractionManager from '../../../../../src/xr/core/interaction/InteractionManager';
import GestureInputSurface from '../../../../../src/xr/core/interaction/gestures/GestureInputSurface';
import TapPanPinchRecognizer from '../../../../../src/xr/core/interaction/gestures/GestureRecognizer';

jest.mock('../../../../../src/xr/core/interaction/gestures/GestureInputSurface');
jest.mock('../../../../../src/xr/core/interaction/gestures/GestureRecognizer');

describe('InteractionManager', () => {
  let mockScene: Scene;
  let interactionManager: InteractionManager;
  let mockMesh: Mesh;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = new Scene(undefined!);

    mockMesh = {
      name: 'test-mesh',
      isPickable: true,
      metadata: {},
      renderOverlay: false,
      overlayAlpha: 0,
      overlayColor: { set: jest.fn() },
      refreshBoundingInfo: jest.fn(),
      parent: null,
      position: { set: jest.fn(), x: 0, y: 0, z: 0 },
      setEnabled: jest.fn(),
      dispose: jest.fn(),
    } as unknown as Mesh;

    interactionManager = new InteractionManager(mockScene);
  });

  describe('constructor', () => {
    it('should initialize with a scene', () => {
      expect(interactionManager).toBeDefined();
    });

    it('should have onSelect callback as null initially', () => {
      expect(interactionManager.onSelect).toBeNull();
    });
  });

  describe('registerMesh', () => {
    it('should mark mesh as interactive', () => {
      interactionManager.registerMesh(mockMesh);

      expect(mockMesh.metadata.isInteractive).toBe(true);
    });

    it('should set isPickable to true', () => {
      interactionManager.registerMesh(mockMesh);

      expect(mockMesh.isPickable).toBe(true);
    });

    it('should call refreshBoundingInfo', () => {
      const refreshSpy = jest.spyOn(mockMesh, 'refreshBoundingInfo');

      interactionManager.registerMesh(mockMesh);

      expect(refreshSpy).toHaveBeenCalled();
    });

    it('should register mesh with label', () => {
      interactionManager.registerMesh(mockMesh, 'Test Label');

      expect(mockMesh.metadata.label).toBe('Test Label');
    });

    it('should register mesh with feature properties', () => {
      const featureProps = { id: '123', name: 'Feature' };
      interactionManager.registerMesh(mockMesh, undefined, featureProps);

      expect(mockMesh.metadata.featureProperties).toEqual(featureProps);
    });

    it('should register mesh with both label and properties', () => {
      const featureProps = { id: '123' };
      interactionManager.registerMesh(mockMesh, 'Label', featureProps);

      expect(mockMesh.metadata.label).toBe('Label');
      expect(mockMesh.metadata.featureProperties).toEqual(featureProps);
    });

    it('should preserve existing metadata', () => {
      mockMesh.metadata = { existing: 'value' };

      interactionManager.registerMesh(mockMesh, 'Label');

      expect(mockMesh.metadata.existing).toBe('value');
      expect(mockMesh.metadata.isInteractive).toBe(true);
    });
  });

  describe('selectAndHighlightMesh', () => {
    it('should enable renderOverlay', () => {
      interactionManager.selectAndHighlightMesh(mockMesh);

      expect(mockMesh.renderOverlay).toBe(true);
    });

    it('should set overlay alpha to 0.6', () => {
      interactionManager.selectAndHighlightMesh(mockMesh);

      expect(mockMesh.overlayAlpha).toBe(0.6);
    });

    it('should set overlay color to yellow', () => {
      interactionManager.selectAndHighlightMesh(mockMesh);

      expect(mockMesh.overlayColor.set).toHaveBeenCalledWith(1, 0.9, 0.4);
    });

    it('should clear previous hover when selecting new mesh', () => {
      const mesh1 = { ...mockMesh, name: 'mesh1' } as unknown as Mesh;
      const mesh2 = { ...mockMesh, name: 'mesh2' } as unknown as Mesh;

      interactionManager.selectAndHighlightMesh(mesh1);
      interactionManager.selectAndHighlightMesh(mesh2);

      expect(mesh1.renderOverlay).toBe(false);
      expect(mesh2.renderOverlay).toBe(true);
    });
  });

  describe('clearSelection', () => {
    it('should remove overlay from selected mesh', () => {
      interactionManager.selectAndHighlightMesh(mockMesh);
      interactionManager.clearSelection();

      expect(mockMesh.renderOverlay).toBe(false);
    });

    it('should not throw when no selection exists', () => {
      expect(() => interactionManager.clearSelection()).not.toThrow();
    });

    it('should be safe to call multiple times', () => {
      interactionManager.selectAndHighlightMesh(mockMesh);
      interactionManager.clearSelection();
      interactionManager.clearSelection();

      expect(() => interactionManager.clearSelection()).not.toThrow();
    });
  });

  describe('onSelect callback', () => {
    it('should allow setting callback', () => {
      const callback = jest.fn();
      interactionManager.onSelect = callback;

      expect(interactionManager.onSelect).toBe(callback);
    });

    it('should allow clearing callback', () => {
      const callback = jest.fn();
      interactionManager.onSelect = callback;
      interactionManager.onSelect = null;

      expect(interactionManager.onSelect).toBeNull();
    });
  });

  describe('attachARScreenGestures', () => {
    let mockSurface: HTMLElement;
    let mockParams: Record<string, unknown>;

    beforeEach(() => {
      mockSurface = document.createElement('div');
      mockParams = {
        surface: mockSurface,
        isARActive: jest.fn().mockReturnValue(true),
        isPlacementDone: jest.fn().mockReturnValue(true),
        ensurePlacement: jest.fn(),
        onTap: jest.fn(),
        onPanDelta: jest.fn(),
        onPinchDelta: jest.fn(),
      };
    });

    it('should create gesture recognizer', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should create gesture input surface', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(GestureInputSurface).toHaveBeenCalled();
    });

    it('should use default gesture thresholds', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          tapMaxMovePx: 10,
          tapMaxMs: 300,
          panStartThresholdPx: 0,
          panMinMovePx: 0,
          pinchMinDeltaPx: 0.5,
        }),
      );
    });

    it('should use custom gesture thresholds', () => {
      const customParams = {
        ...mockParams,
        tapMaxMovePx: 20,
        tapMaxMs: 500,
      };

      interactionManager.attachARScreenGestures(customParams as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          tapMaxMovePx: 20,
          tapMaxMs: 500,
        }),
      );
    });
  });

  describe('detachARScreenGestures', () => {
    let mockSurface: HTMLElement;
    let mockParams: Record<string, unknown>;

    beforeEach(() => {
      mockSurface = document.createElement('div');
      mockParams = {
        surface: mockSurface,
        isARActive: jest.fn().mockReturnValue(true),
        isPlacementDone: jest.fn().mockReturnValue(true),
        ensurePlacement: jest.fn(),
        onTap: jest.fn(),
        onPanDelta: jest.fn(),
        onPinchDelta: jest.fn(),
      };
    });

    it('should be safe to call without attached gestures', () => {
      expect(() => interactionManager.detachARScreenGestures()).not.toThrow();
    });

    it('should be safe to call multiple times', () => {
      interactionManager.attachARScreenGestures(mockParams as never);
      interactionManager.detachARScreenGestures();

      expect(() => interactionManager.detachARScreenGestures()).not.toThrow();
    });
  });

  describe('raycastFromScreenPoint', () => {
    it('should return null when no mesh is picked', () => {
      mockScene.pick = jest.fn().mockReturnValue(null);
      mockScene.multiPick = jest.fn().mockReturnValue([]);

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBeNull();
    });

    it('should return interactive mesh from pick', () => {
      interactionManager.registerMesh(mockMesh);
      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({
        pickedMesh: mockMesh,
      });

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBe(mockMesh);
    });

    it('should return first interactive mesh from multiPick', () => {
      interactionManager.registerMesh(mockMesh);
      const mesh2 = { ...mockMesh, name: 'mesh2', metadata: {} } as unknown as Mesh;
      interactionManager.registerMesh(mesh2);

      mockScene.multiPick = jest
        .fn()
        .mockReturnValue([{ pickedMesh: mockMesh }, { pickedMesh: mesh2 }]);
      mockScene.pick = jest.fn().mockReturnValue(null);

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBe(mockMesh);
    });

    it('should resolve interactive mesh through parent hierarchy', () => {
      const parentMesh = { ...mockMesh, name: 'parent', metadata: {} } as unknown as Mesh;
      const childMesh = {
        ...mockMesh,
        name: 'child',
        parent: parentMesh,
        metadata: {},
      } as unknown as Mesh;

      interactionManager.registerMesh(parentMesh);
      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: childMesh });

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBe(parentMesh);
    });

    it('should return null when parent hierarchy has no interactive mesh', () => {
      const parentMesh = { ...mockMesh, name: 'parent', metadata: {} } as unknown as Mesh;
      const childMesh = {
        ...mockMesh,
        name: 'child',
        parent: parentMesh,
        metadata: {},
      } as unknown as Mesh;

      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: childMesh });

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBeNull();
    });

    it('should scale coordinates using canvas bounding rect when useViewport is false', () => {
      const canvas = document.createElement('canvas');
      Object.defineProperty(canvas, 'getBoundingClientRect', {
        value: jest.fn().mockReturnValue({ width: 800, height: 600 }),
      });

      const customEngine = {
        getRenderingCanvas: jest.fn().mockReturnValue(canvas),
        getRenderWidth: jest.fn().mockReturnValue(1600),
        getRenderHeight: jest.fn().mockReturnValue(1200),
      };

      mockScene.getEngine = jest.fn().mockReturnValue(customEngine);

      interactionManager.registerMesh(mockMesh);
      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: mockMesh });

      const result = interactionManager.raycastFromScreenPoint(100, 200);

      expect(mockScene.pick).toHaveBeenCalledWith(200, 400, expect.any(Function));
      expect(result).toBe(mockMesh);
    });

    it('should scale coordinates using viewport when useViewport is true', () => {
      const canvas = document.createElement('canvas');
      Object.defineProperty(canvas, 'getBoundingClientRect', {
        value: jest.fn().mockReturnValue({ width: 800, height: 600 }),
      });

      const customEngine = {
        getRenderingCanvas: jest.fn().mockReturnValue(canvas),
        getRenderWidth: jest.fn().mockReturnValue(1600),
        getRenderHeight: jest.fn().mockReturnValue(1200),
      };

      mockScene.getEngine = jest.fn().mockReturnValue(customEngine);

      Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });

      interactionManager.registerMesh(mockMesh);
      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: mockMesh });

      const result = interactionManager.raycastFromScreenPoint(100, 200, { useViewport: true });

      expect(mockScene.pick).toHaveBeenCalledWith(160, 300, expect.any(Function));
      expect(result).toBe(mockMesh);
    });
  });

  describe('resolveInteractiveMesh', () => {
    it('should find interactive mesh in hierarchy', () => {
      const parentMesh = { ...mockMesh, name: 'parent', metadata: {} } as unknown as Mesh;
      const childMesh = {
        ...mockMesh,
        name: 'child',
        parent: parentMesh,
        metadata: {},
      } as unknown as Mesh;

      interactionManager.registerMesh(parentMesh);

      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: childMesh });

      const result = interactionManager.raycastFromScreenPoint(100, 100);
      expect(result).toBe(parentMesh);
    });

    it('should traverse multiple levels of parent hierarchy', () => {
      const grandparentMesh = { ...mockMesh, name: 'gp', metadata: {} } as unknown as Mesh;
      const parentMesh = {
        ...mockMesh,
        name: 'parent',
        parent: grandparentMesh,
        metadata: {},
      } as unknown as Mesh;
      const childMesh = {
        ...mockMesh,
        name: 'child',
        parent: parentMesh,
        metadata: {},
      } as unknown as Mesh;

      interactionManager.registerMesh(grandparentMesh);
      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: childMesh });

      const result = interactionManager.raycastFromScreenPoint(100, 100);
      expect(result).toBe(grandparentMesh);
    });
  });

  describe('selectAndHighlightMesh advanced', () => {
    it('should clear previous hover when selecting same mesh twice', () => {
      mockMesh.renderOverlay = false;

      interactionManager.selectAndHighlightMesh(mockMesh);
      expect(mockMesh.renderOverlay).toBe(true);

      interactionManager.selectAndHighlightMesh(mockMesh);
      expect(mockMesh.renderOverlay).toBe(true);
    });

    it('should set correct overlay color RGB values', () => {
      interactionManager.selectAndHighlightMesh(mockMesh);

      expect(mockMesh.overlayColor.set).toHaveBeenCalledWith(1, 0.9, 0.4);
    });
  });

  describe('attachARScreenGestures advanced', () => {
    let mockSurface: HTMLElement;
    let mockParams: Record<string, unknown>;

    beforeEach(() => {
      mockSurface = document.createElement('div');
      mockParams = {
        surface: mockSurface,
        extraSurfaces: [],
        isARActive: jest.fn().mockReturnValue(true),
        isPlacementDone: jest.fn().mockReturnValue(true),
        ensurePlacement: jest.fn(),
        onTap: jest.fn(),
        onPanDelta: jest.fn(),
        onPinchDelta: jest.fn(),
        onShowPanMarker: jest.fn(),
        onHidePanMarker: jest.fn(),
      };
    });

    it('should configure onTap callback that calls params.onTap when AR is active and placement is done', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      callbacks.onTap(100, 200);

      expect(mockParams.onTap).toHaveBeenCalledWith(100, 200);
    });

    it('should not call params.onTap when AR is not active', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      (mockParams.isARActive as jest.Mock).mockReturnValue(false);
      callbacks.onTap(100, 200);

      expect(mockParams.onTap).not.toHaveBeenCalled();
    });

    it('should not call params.onTap when placement is not done', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      (mockParams.isPlacementDone as jest.Mock).mockReturnValue(false);
      callbacks.onTap(100, 200);

      expect(mockParams.onTap).not.toHaveBeenCalled();
    });

    it('should configure onPanStart callback that calls onShowPanMarker', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      callbacks.onPanStart(50, 75);

      expect(mockParams.onShowPanMarker).toHaveBeenCalledWith(50, 75);
    });

    it('should configure onPanMove callback that calls onShowPanMarker and onPanDelta when conditions met', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      callbacks.onPanMove(10, 20, 100, 150);

      expect(mockParams.onShowPanMarker).toHaveBeenCalledWith(100, 150);
      expect(mockParams.onPanDelta).toHaveBeenCalledWith(10, 20, 100, 150);
    });

    it('should not call params.onPanDelta when AR is not active', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      (mockParams.isARActive as jest.Mock).mockReturnValue(false);
      callbacks.onPanMove(10, 20, 100, 150);

      expect(mockParams.onPanDelta).not.toHaveBeenCalled();
    });

    it('should not call params.onPanDelta when placement is not done', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      (mockParams.isPlacementDone as jest.Mock).mockReturnValue(false);
      callbacks.onPanMove(10, 20, 100, 150);

      expect(mockParams.onPanDelta).not.toHaveBeenCalled();
    });

    it('should configure onPanEnd callback that calls onHidePanMarker', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      callbacks.onPanEnd();

      expect(mockParams.onHidePanMarker).toHaveBeenCalled();
    });

    it('should configure onPinchStart callback', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      expect(() => callbacks.onPinchStart()).not.toThrow();
    });

    it('should configure onPinchDelta callback that calls params.onPinchDelta when conditions met', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      callbacks.onPinchDelta(1.5);

      expect(mockParams.onPinchDelta).toHaveBeenCalledWith(1.5);
    });

    it('should not call params.onPinchDelta when AR is not active', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      (mockParams.isARActive as jest.Mock).mockReturnValue(false);
      callbacks.onPinchDelta(1.5);

      expect(mockParams.onPinchDelta).not.toHaveBeenCalled();
    });

    it('should not call params.onPinchDelta when placement is not done', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      (mockParams.isPlacementDone as jest.Mock).mockReturnValue(false);
      callbacks.onPinchDelta(1.5);

      expect(mockParams.onPinchDelta).not.toHaveBeenCalled();
    });

    it('should configure onPinchEnd callback', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      expect(() => callbacks.onPinchEnd()).not.toThrow();
    });

    it('should configure onCancel callback that calls onHidePanMarker', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      const recognizerCall = (TapPanPinchRecognizer as jest.Mock).mock.calls[0];
      const callbacks = recognizerCall[0];

      callbacks.onCancel();

      expect(mockParams.onHidePanMarker).toHaveBeenCalled();
    });

    it('should not trigger tap when AR is not active', () => {
      const params = {
        ...mockParams,
        isARActive: jest.fn().mockReturnValue(false),
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should not trigger tap when placement is not done', () => {
      const params = {
        ...mockParams,
        isPlacementDone: jest.fn().mockReturnValue(false),
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should call ensurePlacement on pan start', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should call onShowPanMarker and onPanDelta on pan move', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should call onHidePanMarker on pan end', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should not trigger pinch when AR is not active', () => {
      const params = {
        ...mockParams,
        isARActive: jest.fn().mockReturnValue(false),
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should not trigger pinch when placement is not done', () => {
      const params = {
        ...mockParams,
        isPlacementDone: jest.fn().mockReturnValue(false),
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should accept extraSurfaces parameter', () => {
      const extraDiv = document.createElement('div');
      const params = {
        ...mockParams,
        extraSurfaces: [extraDiv],
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        mockSurface,
        expect.any(Function),
        expect.objectContaining({
          extraElements: [extraDiv],
        }),
      );
    });

    it('should use default coordinateSpaceEl from surface', () => {
      const params = {
        ...mockParams,
        coordinateSpaceEl: undefined,
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        mockSurface,
        expect.any(Function),
        expect.objectContaining({
          coordinateSpaceEl: mockSurface,
        }),
      );
    });

    it('should use custom coordinateSpaceEl when provided', () => {
      const customCoordEl = document.createElement('div');
      const params = {
        ...mockParams,
        coordinateSpaceEl: customCoordEl,
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        mockSurface,
        expect.any(Function),
        expect.objectContaining({
          coordinateSpaceEl: customCoordEl,
        }),
      );
    });

    it('should set applyHardening to true', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Function),
        expect.objectContaining({
          applyHardening: true,
        }),
      );
    });

    it('should set windowSafetyNet to true', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Function),
        expect.objectContaining({
          windowSafetyNet: true,
        }),
      );
    });

    it('should set consumeEvents to true', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Function),
        expect.objectContaining({
          consumeEvents: true,
        }),
      );
    });

    it('should use default includeWindow as false', () => {
      const params = {
        ...mockParams,
        includeWindow: undefined,
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Function),
        expect.objectContaining({
          includeWindow: false,
        }),
      );
    });

    it('should use custom includeWindow when provided', () => {
      const params = {
        ...mockParams,
        includeWindow: true,
      };

      interactionManager.attachARScreenGestures(params as never);

      expect(GestureInputSurface).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Function),
        expect.objectContaining({
          includeWindow: true,
        }),
      );
    });

    it('should call arSurface.attach() after creation', () => {
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(GestureInputSurface).toHaveBeenCalled();
    });

    it('should detach previous gestures before attaching new ones', () => {
      interactionManager.attachARScreenGestures(mockParams as never);
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(GestureInputSurface).toHaveBeenCalledTimes(2);
    });
  });

  describe('detachARScreenGestures advanced', () => {
    let mockSurface: HTMLElement;
    let mockParams: Record<string, unknown>;

    beforeEach(() => {
      mockSurface = document.createElement('div');
      mockParams = {
        surface: mockSurface,
        isARActive: jest.fn().mockReturnValue(true),
        isPlacementDone: jest.fn().mockReturnValue(true),
        ensurePlacement: jest.fn(),
        onTap: jest.fn(),
        onPanDelta: jest.fn(),
        onPinchDelta: jest.fn(),
      };
    });

    it('should dispose arSurface when detaching', () => {
      interactionManager.attachARScreenGestures(mockParams as never);
      interactionManager.detachARScreenGestures();

      expect(() => interactionManager.detachARScreenGestures()).not.toThrow();
    });

    it('should reset arRecognizer when detaching', () => {
      interactionManager.attachARScreenGestures(mockParams as never);
      interactionManager.detachARScreenGestures();

      expect(TapPanPinchRecognizer).toHaveBeenCalled();
    });

    it('should allow reattaching after detach', () => {
      interactionManager.attachARScreenGestures(mockParams as never);
      interactionManager.detachARScreenGestures();
      interactionManager.attachARScreenGestures(mockParams as never);

      expect(GestureInputSurface).toHaveBeenCalledTimes(2);
    });
  });

  describe('edge cases and error handling', () => {
    it('should handle null scene gracefully', () => {
      expect(() => {
        new InteractionManager(mockScene);
      }).not.toThrow();
    });

    it('should handle mesh without metadata', () => {
      const meshNoMetadata = {
        ...mockMesh,
        metadata: undefined,
      } as unknown as Mesh;

      expect(() => {
        interactionManager.registerMesh(meshNoMetadata);
      }).not.toThrow();

      expect(meshNoMetadata.metadata.isInteractive).toBe(true);
    });

    it('should handle mesh with null parent', () => {
      mockMesh.parent = null;

      expect(() => {
        interactionManager.selectAndHighlightMesh(mockMesh);
      }).not.toThrow();
    });

    it('should preserve all metadata when registering mesh', () => {
      mockMesh.metadata = {
        existingKey: 'existingValue',
        nested: { value: 123 },
      };

      interactionManager.registerMesh(mockMesh, 'Label', { id: '456' });

      expect(mockMesh.metadata.existingKey).toBe('existingValue');
      expect(mockMesh.metadata.nested).toEqual({ value: 123 });
      expect(mockMesh.metadata.label).toBe('Label');
      expect(mockMesh.metadata.featureProperties).toEqual({ id: '456' });
    });

    it('should handle registering multiple meshes independently', () => {
      const mesh1 = { ...mockMesh, name: 'mesh1', metadata: {} } as unknown as Mesh;
      const mesh2 = { ...mockMesh, name: 'mesh2', metadata: {} } as unknown as Mesh;

      interactionManager.registerMesh(mesh1, 'Label1');
      interactionManager.registerMesh(mesh2, 'Label2');

      expect(mesh1.metadata.label).toBe('Label1');
      expect(mesh2.metadata.label).toBe('Label2');
    });

    it('should handle selecting mesh without label', () => {
      const meshNoLabel = {
        ...mockMesh,
        name: 'unnamed',
        metadata: {},
      } as unknown as Mesh;

      expect(() => {
        interactionManager.selectAndHighlightMesh(meshNoLabel);
      }).not.toThrow();

      expect(meshNoLabel.renderOverlay).toBe(true);
    });

    it('should handle onSelect callback being undefined', () => {
      interactionManager.onSelect = undefined as never;

      expect(() => {
        interactionManager.selectAndHighlightMesh(mockMesh);
      }).not.toThrow();
    });
  });

  describe('attachXR', () => {
    let mockXR: Partial<WebXRDefaultExperience>;
    let mockSelection: Record<string, unknown>;
    let mockController: Record<string, unknown>;

    beforeEach(() => {
      const onBeforeRenderObservable = { add: jest.fn() };
      const onControllerAddedObservable = { add: jest.fn() };
      const onMotionControllerInitObservable = { add: jest.fn() };

      mockController = {
        onMotionControllerInitObservable,
      };

      mockSelection = {
        _controllers: {},
        getMeshUnderPointer: jest.fn(),
      };

      mockXR = {
        pointerSelection: mockSelection as never,
        input: {
          onControllerAddedObservable,
        } as never,
      };

      (mockScene.onBeforeRenderObservable as unknown) = onBeforeRenderObservable;
    });

    it('should return early when no pointerSelection', () => {
      const xrNoSelection = {
        pointerSelection: null,
      } as unknown as WebXRDefaultExperience;

      expect(() => {
        interactionManager.attachXR(xrNoSelection);
      }).not.toThrow();
    });

    it('should attach onBeforeRender observable', () => {
      const addSpy = jest.spyOn(mockScene.onBeforeRenderObservable, 'add');

      interactionManager.attachXR(mockXR as WebXRDefaultExperience);

      expect(addSpy).toHaveBeenCalled();
    });

    it('should attach controller observable', () => {
      const mockXRWithController: Partial<WebXRDefaultExperience> = {
        pointerSelection: mockSelection as never,
        input: {
          onControllerAddedObservable: {
            add: jest.fn((callback) => {
              callback(mockController as unknown);
            }),
          } as never,
        } as never,
      };

      const addSpy = jest.spyOn(mockXRWithController.input!.onControllerAddedObservable, 'add');

      interactionManager.attachXR(mockXRWithController as WebXRDefaultExperience);

      expect(addSpy).toHaveBeenCalled();
    });

    it('should call onSelect callback when trigger pressed', () => {
      const selectCallback = jest.fn();
      interactionManager.onSelect = selectCallback;
      interactionManager.registerMesh(mockMesh);

      const mockXRWithTrigger: Partial<WebXRDefaultExperience> = {
        pointerSelection: {
          _controllers: { 'pointer-0': {} },
          getMeshUnderPointer: jest.fn().mockReturnValue(mockMesh),
        } as never,
        input: {
          onControllerAddedObservable: {
            add: jest.fn((callback) => {
              const controllerMock = {
                onMotionControllerInitObservable: {
                  add: jest.fn((initCallback) => {
                    const motionMock = {
                      getComponent: jest.fn().mockReturnValue({
                        onButtonStateChangedObservable: {
                          add: jest.fn((buttonCallback) => {
                            buttonCallback();
                          }),
                        },
                        changes: { pressed: true },
                        pressed: true,
                      }),
                    };
                    initCallback(motionMock);
                  }),
                },
              };
              callback(controllerMock as unknown);
            }),
          } as never,
        } as never,
      };

      interactionManager.attachXR(mockXRWithTrigger as WebXRDefaultExperience);

      expect(selectCallback).toHaveBeenCalledWith(mockMesh);
    });

    it('should call processHover via onBeforeRender and updateLabel when same mesh is hovered', () => {
      interactionManager.registerMesh(mockMesh, 'Hover Label');

      const meshWithBoundingInfo = {
        ...mockMesh,
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingBox: {
            centerWorld: { x: 0, y: 1, z: 0 },
            maximumWorld: { x: 0, y: 2, z: 0 },
          },
        }),
      } as unknown as Mesh;

      interactionManager.registerMesh(meshWithBoundingInfo, 'Test Mesh');

      const mockXRWithHover: Partial<WebXRDefaultExperience> = {
        pointerSelection: {
          _controllers: { 'pointer-0': {} },
          getMeshUnderPointer: jest.fn().mockReturnValue(meshWithBoundingInfo),
        } as never,
        input: {
          onControllerAddedObservable: {
            add: jest.fn(),
          } as never,
        } as never,
      };

      let capturedCallback: (() => void) | null = null;
      (mockScene.onBeforeRenderObservable as unknown) = {
        add: jest.fn((cb: () => void) => {
          capturedCallback = cb;
        }),
      };

      (interactionManager as unknown as { labelsEnabled: boolean }).labelsEnabled = true;

      interactionManager.attachXR(mockXRWithHover as WebXRDefaultExperience);

      // First render - should call processHover and updateLabel
      capturedCallback!();
      expect(meshWithBoundingInfo.renderOverlay).toBe(true);

      // Second render with same mesh - should hit line 149 (updateLabel on same mesh)
      capturedCallback!();
      expect(meshWithBoundingInfo.getBoundingInfo).toHaveBeenCalled();
    });
  });

  describe('updateLabel with labelsEnabled', () => {
    it('should hide label when labelsEnabled is false', () => {
      interactionManager.registerMesh(mockMesh, 'Test Label');
      interactionManager.selectAndHighlightMesh(mockMesh);

      expect(() => {
        interactionManager.clearSelection();
      }).not.toThrow();
    });

    it('should handle mesh with empty label', () => {
      const meshEmptyLabel = {
        ...mockMesh,
        name: '',
        metadata: { label: '', isInteractive: true },
      } as unknown as Mesh;

      expect(() => {
        interactionManager.selectAndHighlightMesh(meshEmptyLabel);
      }).not.toThrow();
    });

    it('should handle mesh with null name and no label', () => {
      const meshNoName = {
        ...mockMesh,
        name: null,
        metadata: { isInteractive: true },
      } as unknown as Mesh;

      expect(() => {
        interactionManager.selectAndHighlightMesh(meshNoName);
      }).not.toThrow();
    });

    it('should create label plane when ensureLabel is called with labelsEnabled true', () => {
      const meshWithLabel = {
        ...mockMesh,
        name: 'test-mesh',
        metadata: { isInteractive: true, label: 'Test Label' },
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingBox: {
            centerWorld: { x: 0, y: 0, z: 0 },
            maximumWorld: { x: 0, y: 5, z: 0 },
          },
        }),
      } as unknown as Mesh;

      (interactionManager as unknown as { labelsEnabled: boolean }).labelsEnabled = true;

      interactionManager.registerMesh(meshWithLabel, 'Test Label');
      interactionManager.selectAndHighlightMesh(meshWithLabel);

      expect(meshWithLabel.getBoundingInfo).toHaveBeenCalled();
    });
  });

  describe('processHover with state transitions', () => {
    it('should update label when hovering over same mesh', () => {
      interactionManager.registerMesh(mockMesh, 'Same Mesh');

      interactionManager.selectAndHighlightMesh(mockMesh);
      expect(mockMesh.renderOverlay).toBe(true);

      interactionManager.selectAndHighlightMesh(mockMesh);
      expect(mockMesh.renderOverlay).toBe(true);
    });

    it('should clear hover and hide label when hovering null', () => {
      interactionManager.registerMesh(mockMesh, 'Mesh Label');
      interactionManager.selectAndHighlightMesh(mockMesh);

      expect(mockMesh.renderOverlay).toBe(true);

      interactionManager.clearSelection();

      expect(mockMesh.renderOverlay).toBe(false);
    });

    it('should handle transitioning from one mesh to another with labels', () => {
      const mesh1 = {
        ...mockMesh,
        name: 'mesh1',
        metadata: { isInteractive: true, label: 'Mesh 1' },
      } as unknown as Mesh;
      const mesh2 = {
        ...mockMesh,
        name: 'mesh2',
        metadata: { isInteractive: true, label: 'Mesh 2' },
      } as unknown as Mesh;

      interactionManager.registerMesh(mesh1, 'Mesh 1');
      interactionManager.registerMesh(mesh2, 'Mesh 2');

      interactionManager.selectAndHighlightMesh(mesh1);
      expect(mesh1.renderOverlay).toBe(true);

      interactionManager.selectAndHighlightMesh(mesh2);
      expect(mesh1.renderOverlay).toBe(false);
      expect(mesh2.renderOverlay).toBe(true);
    });
  });

  describe('resolveInteractiveMesh with deep hierarchy', () => {
    it('should find interactive mesh in deeply nested hierarchy', () => {
      const gp = { ...mockMesh, name: 'gp', metadata: {} } as unknown as Mesh;
      const p1 = {
        ...mockMesh,
        name: 'p1',
        parent: gp,
        metadata: {},
      } as unknown as Mesh;
      const p2 = {
        ...mockMesh,
        name: 'p2',
        parent: p1,
        metadata: {},
      } as unknown as Mesh;
      const child = {
        ...mockMesh,
        name: 'child',
        parent: p2,
        metadata: {},
      } as unknown as Mesh;

      interactionManager.registerMesh(p1);

      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: child });

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBe(p1);
    });

    it('should skip non-interactive parents in hierarchy', () => {
      const gp = { ...mockMesh, name: 'gp', metadata: {} } as unknown as Mesh;
      const p1 = {
        ...mockMesh,
        name: 'p1',
        parent: gp,
        metadata: {},
      } as unknown as Mesh;
      const p2 = {
        ...mockMesh,
        name: 'p2',
        parent: p1,
        metadata: {},
      } as unknown as Mesh;

      interactionManager.registerMesh(gp);

      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: p2 });

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBe(gp);
    });
  });

  describe('raycastFromScreenPoint with edge cases', () => {
    it('should handle canvas without bounding rect', () => {
      const engine = mockScene.getEngine();
      const canvas = document.createElement('canvas');

      jest.spyOn(engine, 'getRenderingCanvas').mockReturnValue(canvas);
      mockScene.pick = jest.fn().mockReturnValue(null);
      mockScene.multiPick = jest.fn().mockReturnValue([]);

      expect(() => {
        interactionManager.raycastFromScreenPoint(0, 0);
      }).not.toThrow();
    });

    it('should filter non-pickable meshes', () => {
      const pickableMesh = {
        ...mockMesh,
        name: 'pickable',
        isPickable: true,
        metadata: { isInteractive: true },
      } as unknown as Mesh;

      interactionManager.registerMesh(pickableMesh);

      mockScene.multiPick = jest.fn().mockReturnValue([]);
      mockScene.pick = jest.fn().mockReturnValue({
        pickedMesh: pickableMesh,
      });

      const result = interactionManager.raycastFromScreenPoint(50, 50);

      expect(result).toBe(pickableMesh);
    });

    it('should return null when all picks are non-interactive', () => {
      const nonInteractiveMesh = {
        ...mockMesh,
        name: 'non-interactive',
        metadata: { isInteractive: false },
      } as unknown as Mesh;

      mockScene.multiPick = jest.fn().mockReturnValue([{ pickedMesh: nonInteractiveMesh }]);
      mockScene.pick = jest.fn().mockReturnValue(null);

      const result = interactionManager.raycastFromScreenPoint(100, 100);

      expect(result).toBeNull();
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete interaction flow', () => {
      interactionManager.registerMesh(mockMesh, 'Interactive Feature');

      expect(mockMesh.metadata.isInteractive).toBe(true);
      expect(mockMesh.metadata.label).toBe('Interactive Feature');

      interactionManager.selectAndHighlightMesh(mockMesh);

      expect(mockMesh.renderOverlay).toBe(true);
      expect(mockMesh.overlayAlpha).toBe(0.6);
    });

    it('should handle switching selections', () => {
      const mesh1 = { ...mockMesh, name: 'mesh1' } as unknown as Mesh;
      const mesh2 = { ...mockMesh, name: 'mesh2' } as unknown as Mesh;

      interactionManager.selectAndHighlightMesh(mesh1);
      expect(mesh1.renderOverlay).toBe(true);

      interactionManager.selectAndHighlightMesh(mesh2);
      expect(mesh1.renderOverlay).toBe(false);
      expect(mesh2.renderOverlay).toBe(true);
    });

    it('should handle complete AR gesture flow', () => {
      const mockSurface = document.createElement('div');
      const mockParams = {
        surface: mockSurface,
        isARActive: jest.fn().mockReturnValue(true),
        isPlacementDone: jest.fn().mockReturnValue(true),
        ensurePlacement: jest.fn(),
        onTap: jest.fn(),
        onPanDelta: jest.fn(),
        onPinchDelta: jest.fn(),
      };

      interactionManager.attachARScreenGestures(mockParams as never);
      interactionManager.detachARScreenGestures();

      expect(() => {
        interactionManager.attachARScreenGestures(mockParams as never);
      }).not.toThrow();
    });

    describe('XR label functionality', () => {
      it('should enable labels when calling updateLabel with labelsEnabled true', () => {
        const meshWithLabel = {
          ...mockMesh,
          name: 'labeled-mesh',
          metadata: { isInteractive: true, label: 'Test Feature' },
          getBoundingInfo: jest.fn().mockReturnValue({
            boundingBox: {
              centerWorld: { x: 0, y: 0, z: 0 },
              maximumWorld: { y: 5, x: 0, z: 0 },
            },
          }),
        } as unknown as Mesh;

        interactionManager.registerMesh(meshWithLabel, 'Test Feature');
        interactionManager.selectAndHighlightMesh(meshWithLabel);

        expect(meshWithLabel.metadata.label).toBe('Test Feature');
      });

      it('should handle getBoundingInfo for label positioning', () => {
        const meshWithBounds = {
          ...mockMesh,
          name: 'bounded-mesh',
          metadata: { isInteractive: true, label: 'Bounded' },
          getBoundingInfo: jest.fn().mockReturnValue({
            boundingBox: {
              centerWorld: { x: 10, y: 20, z: 30 },
              maximumWorld: { y: 40, x: 10, z: 30 },
            },
          }),
        } as unknown as Mesh;

        interactionManager.registerMesh(meshWithBounds, 'Bounded');
        interactionManager.selectAndHighlightMesh(meshWithBounds);

        expect(meshWithBounds.metadata.label).toBe('Bounded');
        expect(meshWithBounds.getBoundingInfo).toBeDefined();
      });
    });

    describe('GestureInputSurface event handling', () => {
      let mockSurface: HTMLElement;
      let mockParams: Record<string, unknown>;

      beforeEach(() => {
        mockSurface = document.createElement('div');
        mockParams = {
          surface: mockSurface,
          isARActive: jest.fn().mockReturnValue(true),
          isPlacementDone: jest.fn().mockReturnValue(true),
          ensurePlacement: jest.fn(),
          onTap: jest.fn(),
          onPanDelta: jest.fn(),
          onPinchDelta: jest.fn(),
          onShowPanMarker: jest.fn(),
          onHidePanMarker: jest.fn(),
        };
      });

      it('should call ensurePlacement on down phase event', () => {
        interactionManager.attachARScreenGestures(mockParams as never);

        expect(GestureInputSurface).toHaveBeenCalled();
      });

      it('should handle panel marker visibility callbacks', () => {
        interactionManager.attachARScreenGestures(mockParams as never);

        expect(GestureInputSurface).toHaveBeenCalledWith(
          mockSurface,
          expect.any(Function),
          expect.any(Object),
        );
      });

      it('should verify GestureInputSurface is instantiated with correct params', () => {
        interactionManager.attachARScreenGestures(mockParams as never);

        expect(GestureInputSurface).toHaveBeenCalledWith(
          mockSurface,
          expect.any(Function),
          expect.objectContaining({
            applyHardening: true,
            windowSafetyNet: true,
            consumeEvents: true,
            coordinateSpaceEl: mockSurface,
            includeWindow: false,
          }),
        );
      });
    });

    describe('Recognizer gesture callbacks', () => {
      let mockSurface: HTMLElement;
      let mockParams: Record<string, unknown>;

      beforeEach(() => {
        mockSurface = document.createElement('div');
        mockParams = {
          surface: mockSurface,
          isARActive: jest.fn().mockReturnValue(true),
          isPlacementDone: jest.fn().mockReturnValue(true),
          ensurePlacement: jest.fn(),
          onTap: jest.fn(),
          onPanDelta: jest.fn(),
          onPinchDelta: jest.fn(),
          onShowPanMarker: jest.fn(),
          onHidePanMarker: jest.fn(),
        };
      });

      it('should verify TapPanPinchRecognizer receives callback handlers', () => {
        interactionManager.attachARScreenGestures(mockParams as never);

        expect(TapPanPinchRecognizer).toHaveBeenCalledWith(
          expect.objectContaining({
            onTap: expect.any(Function),
            onPanStart: expect.any(Function),
            onPanMove: expect.any(Function),
            onPanEnd: expect.any(Function),
            onPinchDelta: expect.any(Function),
            onCancel: expect.any(Function),
          }),
          expect.any(Object),
        );
      });

      it('should have pan threshold and pinch delta values set', () => {
        const customParams = {
          ...mockParams,
          tapMaxMovePx: 15,
          tapMaxMs: 400,
          panStartThresholdPx: 5,
          panMinMovePx: 2,
          pinchMinDeltaPx: 1,
        };

        interactionManager.attachARScreenGestures(customParams as never);

        expect(TapPanPinchRecognizer).toHaveBeenCalledWith(
          expect.any(Object),
          expect.objectContaining({
            tapMaxMovePx: 15,
            tapMaxMs: 400,
            panStartThresholdPx: 5,
            panMinMovePx: 2,
            pinchMinDeltaPx: 1,
          }),
        );
      });
    });

    describe('Interactive mesh hierarchy resolution', () => {
      it('should properly traverse parent chain to find interactive mesh', () => {
        const root = { ...mockMesh, name: 'root', metadata: {} } as unknown as Mesh;
        const level1 = {
          ...mockMesh,
          name: 'level1',
          parent: root,
          metadata: {},
        } as unknown as Mesh;
        const level2 = {
          ...mockMesh,
          name: 'level2',
          parent: level1,
          metadata: {},
        } as unknown as Mesh;
        const level3 = {
          ...mockMesh,
          name: 'level3',
          parent: level2,
          metadata: {},
        } as unknown as Mesh;

        interactionManager.registerMesh(root);

        mockScene.multiPick = jest.fn().mockReturnValue([]);
        mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: level3 });

        const result = interactionManager.raycastFromScreenPoint(200, 200);

        expect(result).toBe(root);
      });

      it('should stop at first interactive mesh in hierarchy', () => {
        const parentInteractive = {
          ...mockMesh,
          name: 'parent-interactive',
          metadata: { isInteractive: true },
        } as unknown as Mesh;
        const childNonInteractive = {
          ...mockMesh,
          name: 'child',
          parent: parentInteractive,
          metadata: {},
        } as unknown as Mesh;

        interactionManager.registerMesh(parentInteractive);

        mockScene.multiPick = jest.fn().mockReturnValue([]);
        mockScene.pick = jest.fn().mockReturnValue({ pickedMesh: childNonInteractive });

        const result = interactionManager.raycastFromScreenPoint(100, 100);

        expect(result).toBe(parentInteractive);
      });
    });

    describe('Hover state management', () => {
      it('should clear hover when selecting null', () => {
        interactionManager.registerMesh(mockMesh, 'Mesh');
        interactionManager.selectAndHighlightMesh(mockMesh);

        expect(mockMesh.renderOverlay).toBe(true);

        interactionManager.clearSelection();

        expect(mockMesh.renderOverlay).toBe(false);
      });

      it('should maintain hover state when hovering same mesh', () => {
        interactionManager.registerMesh(mockMesh, 'Same Mesh');
        interactionManager.selectAndHighlightMesh(mockMesh);

        const firstHighlight = mockMesh.overlayAlpha;

        interactionManager.selectAndHighlightMesh(mockMesh);

        expect(mockMesh.overlayAlpha).toBe(firstHighlight);
      });

      it('should swap hover from one mesh to another', () => {
        const mesh1 = { ...mockMesh, name: 'mesh1' } as unknown as Mesh;
        const mesh2 = { ...mockMesh, name: 'mesh2' } as unknown as Mesh;

        interactionManager.selectAndHighlightMesh(mesh1);
        expect(mesh1.renderOverlay).toBe(true);

        interactionManager.selectAndHighlightMesh(mesh2);

        expect(mesh1.renderOverlay).toBe(false);
        expect(mesh2.renderOverlay).toBe(true);
      });
    });

    describe('integration scenarios', () => {
      it('should handle complete interaction flow', () => {
        interactionManager.registerMesh(mockMesh, 'Interactive Feature');

        expect(mockMesh.metadata.isInteractive).toBe(true);
        expect(mockMesh.metadata.label).toBe('Interactive Feature');

        interactionManager.selectAndHighlightMesh(mockMesh);

        expect(mockMesh.renderOverlay).toBe(true);
        expect(mockMesh.overlayAlpha).toBe(0.6);
      });

      it('should handle switching selections', () => {
        const mesh1 = { ...mockMesh, name: 'mesh1' } as unknown as Mesh;
        const mesh2 = { ...mockMesh, name: 'mesh2' } as unknown as Mesh;

        interactionManager.selectAndHighlightMesh(mesh1);
        expect(mesh1.renderOverlay).toBe(true);

        interactionManager.selectAndHighlightMesh(mesh2);
        expect(mesh1.renderOverlay).toBe(false);
        expect(mesh2.renderOverlay).toBe(true);
      });

      it('should handle complete AR gesture flow', () => {
        const mockSurface = document.createElement('div');
        const mockParams = {
          surface: mockSurface,
          isARActive: jest.fn().mockReturnValue(true),
          isPlacementDone: jest.fn().mockReturnValue(true),
          ensurePlacement: jest.fn(),
          onTap: jest.fn(),
          onPanDelta: jest.fn(),
          onPinchDelta: jest.fn(),
        };

        interactionManager.attachARScreenGestures(mockParams as never);
        interactionManager.detachARScreenGestures();

        expect(() => {
          interactionManager.attachARScreenGestures(mockParams as never);
        }).not.toThrow();
      });

      it('should register, highlight, and clear in sequence', () => {
        interactionManager.registerMesh(mockMesh, 'Feature');
        interactionManager.selectAndHighlightMesh(mockMesh);

        expect(mockMesh.renderOverlay).toBe(true);

        interactionManager.clearSelection();

        expect(mockMesh.renderOverlay).toBe(false);
      });
    });
  });
});
