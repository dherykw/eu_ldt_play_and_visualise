// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Scene, ActionManager } from '@babylonjs/core';
import { ButtonFactory, type ButtonConfig } from '../../../../../src/xr/core/ui/ButtonFactory';
import { XRUITheme } from '../../../../../src/xr/core/ui/XRUITheme';

describe('ButtonFactory', () => {
  let mockScene: Scene;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {} as Scene;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createButton', () => {
    it('should create a button with basic configuration', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 1, y: 2, z: 3 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result).toBeDefined();
      expect(result.mesh).toBeDefined();
      expect(result.material).toBeDefined();
      expect(result.updateColors).toBeDefined();
      expect(typeof result.updateColors).toBe('function');
    });

    it('should create mesh with correct id', () => {
      const config: ButtonConfig = {
        id: 'my-custom-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.name).toBe('my-custom-button');
    });

    it('should set mesh position correctly', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 5, y: 10, z: 15 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.position.set).toHaveBeenCalledWith(5, 10, 15);
    });

    it('should make mesh pickable', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.isPickable).toBe(true);
    });

    it('should create material with correct name', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.material.name).toBe('test-buttonMat');
    });

    it('should apply default theme colors to material', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.material.diffuseColor.r).toBe(XRUITheme.colors.button.normal.diffuse.r);
      expect(result.material.diffuseColor.g).toBe(XRUITheme.colors.button.normal.diffuse.g);
      expect(result.material.diffuseColor.b).toBe(XRUITheme.colors.button.normal.diffuse.b);
      expect(result.material.emissiveColor.r).toBe(XRUITheme.colors.button.normal.emissive.r);
      expect(result.material.emissiveColor.g).toBe(XRUITheme.colors.button.normal.emissive.g);
      expect(result.material.emissiveColor.b).toBe(XRUITheme.colors.button.normal.emissive.b);
    });

    it('should attach material to mesh', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.material).toBe(result.material);
    });

    it('should create action manager for mesh', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.actionManager).toBeDefined();
      expect(result.mesh.actionManager).toBeInstanceOf(ActionManager);
    });

    it('should register pointer over action with hover enter callback', () => {
      const onHoverEnter = jest.fn();
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
        onHoverEnter,
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.actionManager).toBeDefined();
      expect(result.mesh.actionManager!.registerAction).toHaveBeenCalled();
      const calls = (result.mesh.actionManager!.registerAction as jest.Mock).mock.calls;
      const pointerOverCall = calls.find(
        (call) => call[0]?.trigger === ActionManager.OnPointerOverTrigger,
      );
      expect(pointerOverCall).toBeDefined();
    });

    it('should register pointer out action with hover exit callback', () => {
      const onHoverExit = jest.fn();
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
        onHoverExit,
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.actionManager).toBeDefined();
      const calls = (result.mesh.actionManager!.registerAction as jest.Mock).mock.calls;
      const pointerOutCall = calls.find(
        (call) => call[0]?.trigger === ActionManager.OnPointerOutTrigger,
      );
      expect(pointerOutCall).toBeDefined();
    });

    it('should register pick action with click callback', () => {
      const onClick = jest.fn();
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
        onClick,
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.actionManager).toBeDefined();
      const calls = (result.mesh.actionManager!.registerAction as jest.Mock).mock.calls;
      const pickCall = calls.find((call) => call[0]?.trigger === ActionManager.OnPickTrigger);
      expect(pickCall).toBeDefined();
    });

    it('should work without hover callbacks', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      expect(() => {
        ButtonFactory.createButton(mockScene, config);
      }).not.toThrow();
    });

    it('should work without click callback', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      expect(() => {
        ButtonFactory.createButton(mockScene, config);
      }).not.toThrow();
    });

    it('should use default theme when custom theme is not provided', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.material.diffuseColor.r).toBe(XRUITheme.colors.button.normal.diffuse.r);
      expect(result.material.diffuseColor.g).toBe(XRUITheme.colors.button.normal.diffuse.g);
      expect(result.material.diffuseColor.b).toBe(XRUITheme.colors.button.normal.diffuse.b);
    });
  });

  describe('updateColors', () => {
    it('should update to normal state colors', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);
      result.updateColors('normal');

      expect(result.material.diffuseColor.r).toBe(XRUITheme.colors.button.normal.diffuse.r);
      expect(result.material.diffuseColor.g).toBe(XRUITheme.colors.button.normal.diffuse.g);
      expect(result.material.diffuseColor.b).toBe(XRUITheme.colors.button.normal.diffuse.b);
    });

    it('should update to hover state colors', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);
      result.updateColors('hover');

      expect(result.material.diffuseColor.r).toBe(XRUITheme.colors.button.hover.diffuse.r);
      expect(result.material.diffuseColor.g).toBe(XRUITheme.colors.button.hover.diffuse.g);
      expect(result.material.diffuseColor.b).toBe(XRUITheme.colors.button.hover.diffuse.b);
    });

    it('should update to active state colors', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);
      result.updateColors('active');

      expect(result.material.diffuseColor.r).toBe(XRUITheme.colors.button.active.diffuse.r);
      expect(result.material.diffuseColor.g).toBe(XRUITheme.colors.button.active.diffuse.g);
      expect(result.material.diffuseColor.b).toBe(XRUITheme.colors.button.active.diffuse.b);
    });

    it('should clone colors instead of direct reference', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);
      const cloneSpy = jest.spyOn(XRUITheme.colors.button.hover.diffuse, 'clone');

      result.updateColors('hover');

      expect(cloneSpy).toHaveBeenCalled();
    });
  });

  describe('interaction behavior', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should call onHoverEnter when hovering', () => {
      const onHoverEnter = jest.fn();
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
        onHoverEnter,
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.actionManager).toBeDefined();
      const calls = (result.mesh.actionManager!.registerAction as jest.Mock).mock.calls;
      const pointerOverCall = calls.find(
        (call) => call[0]?.trigger === ActionManager.OnPointerOverTrigger,
      );

      if (pointerOverCall && pointerOverCall[0]?._executeFn) {
        pointerOverCall[0]._executeFn();
      }

      expect(onHoverEnter).toHaveBeenCalledTimes(1);
    });

    it('should call onHoverExit when leaving hover', () => {
      const onHoverExit = jest.fn();
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
        onHoverExit,
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.actionManager).toBeDefined();
      const calls = (result.mesh.actionManager!.registerAction as jest.Mock).mock.calls;
      const pointerOutCall = calls.find(
        (call) => call[0]?.trigger === ActionManager.OnPointerOutTrigger,
      );

      if (pointerOutCall && pointerOutCall[0]?._executeFn) {
        pointerOutCall[0]._executeFn();
      }

      expect(onHoverExit).toHaveBeenCalledTimes(1);
    });

    it('should call onClick when clicked', () => {
      const onClick = jest.fn();
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
        onClick,
      };

      const result = ButtonFactory.createButton(mockScene, config);

      expect(result.mesh.actionManager).toBeDefined();
      const calls = (result.mesh.actionManager!.registerAction as jest.Mock).mock.calls;
      const pickCall = calls.find((call) => call[0]?.trigger === ActionManager.OnPickTrigger);

      if (pickCall && pickCall[0]?._executeFn) {
        pickCall[0]._executeFn();
      }

      jest.advanceTimersByTime(XRUITheme.timing.clickFeedback);

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should not throw error when callbacks are undefined', () => {
      const config: ButtonConfig = {
        id: 'test-button',
        position: { x: 0, y: 0, z: 0 },
      };

      const result = ButtonFactory.createButton(mockScene, config);
      expect(result.mesh.actionManager).toBeDefined();
      const calls = (result.mesh.actionManager!.registerAction as jest.Mock).mock.calls;

      expect(() => {
        calls.forEach((call) => {
          if (call[0]?._executeFn) {
            call[0]._executeFn();
          }
        });
      }).not.toThrow();
    });
  });

  describe('multiple buttons', () => {
    it('should create multiple independent buttons', () => {
      const config1: ButtonConfig = {
        id: 'button-1',
        position: { x: 0, y: 0, z: 0 },
      };

      const config2: ButtonConfig = {
        id: 'button-2',
        position: { x: 1, y: 1, z: 1 },
      };

      const result1 = ButtonFactory.createButton(mockScene, config1);
      const result2 = ButtonFactory.createButton(mockScene, config2);

      expect(result1.mesh).not.toBe(result2.mesh);
      expect(result1.material).not.toBe(result2.material);
      expect(result1.mesh.name).toBe('button-1');
      expect(result2.mesh.name).toBe('button-2');
    });

    it('should have independent callbacks for each button', () => {
      const onClick1 = jest.fn();
      const onClick2 = jest.fn();

      const config1: ButtonConfig = {
        id: 'button-1',
        position: { x: 0, y: 0, z: 0 },
        onClick: onClick1,
      };

      const config2: ButtonConfig = {
        id: 'button-2',
        position: { x: 1, y: 1, z: 1 },
        onClick: onClick2,
      };

      const result1 = ButtonFactory.createButton(mockScene, config1);
      const result2 = ButtonFactory.createButton(mockScene, config2);

      expect(result1.mesh.actionManager).toBeDefined();
      expect(result2.mesh.actionManager).toBeDefined();
      const calls1 = (result1.mesh.actionManager!.registerAction as jest.Mock).mock.calls;
      const pickCall1 = calls1.find((call) => call[0]?.trigger === ActionManager.OnPickTrigger);

      if (pickCall1 && pickCall1[0]?._executeFn) {
        pickCall1[0]._executeFn();
      }

      expect(onClick1).toHaveBeenCalledTimes(1);
      expect(onClick2).not.toHaveBeenCalled();
    });
  });
});
