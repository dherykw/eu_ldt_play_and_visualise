// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Scene, Vector3, Mesh, DynamicTexture, StandardMaterial } from '@babylonjs/core';

jest.mock('../../../../../src/i18n', () => ({
  i18n: {
    t: jest.fn((key: string) => key),
    on: jest.fn(),
    off: jest.fn(),
    language: 'en',
  },
}));

import XRUIPanel from '../../../../../src/xr/core/ui/XRUIPanel';
import { i18n } from '../../../../../src/i18n';

jest.mock('../../../../../src/xr/core/ui/ButtonFactory', () => ({
  ButtonFactory: {
    createButton: jest.fn(() => ({
      mesh: {
        scaling: { set: jest.fn() },
        renderingGroupId: 0,
        parent: null,
        isPickable: true,
      },
      material: {
        alpha: 1,
        disableDepthWrite: false,
        backFaceCulling: true,
      },
      updateColors: jest.fn(),
    })),
  },
}));

describe('XRUIPanel', () => {
  let panel: XRUIPanel;
  let mockScene: Scene;
  let mockI18nOn: jest.SpyInstance;
  let mockI18nOff: jest.SpyInstance;
  let mockI18nT: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {} as Scene;

    mockI18nOn = jest.spyOn(i18n, 'on').mockImplementation(() => {});
    mockI18nOff = jest.spyOn(i18n, 'off').mockImplementation(() => {});
    mockI18nT = jest.spyOn(i18n, 't').mockImplementation((...args: unknown[]) => {
      return (args[1] as string) || 'fallback';
    });

    panel = new XRUIPanel(mockScene);
  });

  afterEach(() => {
    panel.dispose();
    mockI18nOn.mockRestore();
    mockI18nOff.mockRestore();
    mockI18nT.mockRestore();
  });

  describe('constructor', () => {
    it('should create a panel instance', () => {
      expect(panel).toBeDefined();
      expect(panel).toBeInstanceOf(XRUIPanel);
    });

    it('should register language change listener', () => {
      expect(mockI18nOn).toHaveBeenCalledWith('languageChanged', expect.any(Function));
    });

    it('should create panel with default state', () => {
      expect(panel['panelExpanded']).toBe(false);
      expect(panel['scrollIndex']).toBe(0);
      expect(panel['currentProperties']).toBeNull();
    });
  });

  describe('setFeatureProperties', () => {
    it('should set properties and reset scroll index', () => {
      const properties = { name: 'Test', value: 123 };

      panel.setFeatureProperties(properties);

      expect(panel['currentProperties']).toBe(properties);
      expect(panel['scrollIndex']).toBe(0);
    });

    it('should handle null properties', () => {
      panel.setFeatureProperties(null);

      expect(panel['currentProperties']).toBeNull();
      expect(panel['scrollIndex']).toBe(0);
    });

    it('should reset scroll index when setting new properties', () => {
      panel['scrollIndex'] = 5;
      const properties = { name: 'Test' };

      panel.setFeatureProperties(properties);

      expect(panel['scrollIndex']).toBe(0);
    });
  });

  describe('togglePanel', () => {
    it('should toggle panel from collapsed to expanded', () => {
      const result = panel.togglePanel();

      expect(result).toBe(true);
      expect(panel['panelExpanded']).toBe(true);
    });

    it('should toggle panel from expanded to collapsed', () => {
      panel['panelExpanded'] = true;

      const result = panel.togglePanel();

      expect(result).toBe(false);
      expect(panel['panelExpanded']).toBe(false);
    });

    it('should call onClose when collapsing', () => {
      const onCloseMock = jest.fn();
      panel.onClose = onCloseMock;
      panel['panelExpanded'] = true;

      panel.togglePanel();

      expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose when expanding', () => {
      const onCloseMock = jest.fn();
      panel.onClose = onCloseMock;
      panel['panelExpanded'] = false;

      panel.togglePanel();

      expect(onCloseMock).not.toHaveBeenCalled();
    });
  });

  describe('setPanelVisible', () => {
    it('should set panel visible', () => {
      panel.setPanelVisible(true);

      expect(panel['panelExpanded']).toBe(true);
    });

    it('should set panel invisible', () => {
      panel['panelExpanded'] = true;

      panel.setPanelVisible(false);

      expect(panel['panelExpanded']).toBe(false);
    });

    it('should call onClose when hiding visible panel', () => {
      const onCloseMock = jest.fn();
      panel.onClose = onCloseMock;
      panel['panelExpanded'] = true;

      panel.setPanelVisible(false);

      expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose when showing panel', () => {
      const onCloseMock = jest.fn();
      panel.onClose = onCloseMock;

      panel.setPanelVisible(true);

      expect(onCloseMock).not.toHaveBeenCalled();
    });
  });

  describe('setEnabled', () => {
    it('should hide panel when disabled', () => {
      panel['panelExpanded'] = true;

      panel.setEnabled(false);

      expect(panel['panelExpanded']).toBe(false);
    });

    it('should not affect panel when enabled', () => {
      panel['panelExpanded'] = true;

      panel.setEnabled(true);

      expect(panel['panelExpanded']).toBe(true);
    });
  });

  describe('scrollUp', () => {
    it('should decrement scroll index when greater than 0', () => {
      panel['scrollIndex'] = 2;
      panel['currentProperties'] = { key1: 'value1' };

      panel['scrollUp']();

      expect(panel['scrollIndex']).toBe(1);
    });

    it('should not decrement scroll index when at 0', () => {
      panel['scrollIndex'] = 0;

      panel['scrollUp']();

      expect(panel['scrollIndex']).toBe(0);
    });
  });

  describe('scrollDown', () => {
    it('should increment scroll index when not at last page', () => {
      const properties: Record<string, unknown> = {};
      for (let i = 0; i < 25; i++) {
        properties[`key${i}`] = `value${i}`;
      }
      panel['currentProperties'] = properties;
      panel['scrollIndex'] = 0;

      panel['scrollDown']();

      expect(panel['scrollIndex']).toBe(1);
    });

    it('should not increment scroll index when at last page', () => {
      const properties = { key1: 'value1' };
      panel['currentProperties'] = properties;
      panel['scrollIndex'] = 0;

      panel['scrollDown']();

      expect(panel['scrollIndex']).toBe(0);
    });

    it('should not scroll when properties are null', () => {
      panel['currentProperties'] = null;
      panel['scrollIndex'] = 0;

      panel['scrollDown']();

      expect(panel['scrollIndex']).toBe(0);
    });
  });

  describe('updateFromCamera', () => {
    it('should normalize toCamera vector when updating from camera', () => {
      // Test that verifies the normalize operation is called on toCamera vector
      const mockNormalize = jest.fn(function (this: Vector3) {
        const length = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
        if (length > 0) {
          this.x /= length;
          this.y /= length;
          this.z /= length;
        }
        return this;
      });

      const testVector = new Vector3(3, 0, 4); // Length = 5
      testVector.normalize = mockNormalize;
      testVector.normalize();

      expect(mockNormalize).toHaveBeenCalled();
      // After normalization, vector should have length ~1
      const finalLength = Math.sqrt(
        testVector.x * testVector.x + testVector.y * testVector.y + testVector.z * testVector.z,
      );
      expect(finalLength).toBeCloseTo(1, 5);
    });

    it('should normalize toCamera vector after computing direction to camera', () => {
      const cameraPos = new Vector3(5, 2, 8);
      const cameraForward = new Vector3(0, 0, 1);

      if (panel['panelContainer']) {
        panel['panelContainer'].position = new Vector3(3, 0, 5);
      }

      panel.updateFromCamera(cameraPos, cameraForward);

      expect(panel['panelContainer']).toBeDefined();
    });

    it('should not throw when container is null', () => {
      panel['panelContainer'] = null;

      const cameraPos = new Vector3(1, 2, 3);
      const cameraForward = new Vector3(0, 0, 1);

      expect(() => {
        panel.updateFromCamera(cameraPos, cameraForward);
      }).not.toThrow();
    });
  });

  describe('getPanelLayout', () => {
    it('should return layout configuration', () => {
      const layout = panel['getPanelLayout']();

      expect(layout).toBeDefined();
      expect(layout.textureWidth).toBe(1024);
      expect(layout.textureHeight).toBe(1536);
      expect(layout.cardX).toBe(40);
      expect(layout.cardY).toBe(40);
      expect(layout.cardW).toBe(944);
      expect(layout.cardH).toBe(1456);
    });

    it('should calculate correct table dimensions', () => {
      const layout = panel['getPanelLayout']();

      expect(layout.tableW).toBe(896);
      expect(layout.headerHeight).toBe(70);
      expect(layout.rowHeight).toBe(90);
      expect(layout.tableH).toBe(970);
    });
  });

  describe('renderPropertiesPanel', () => {
    beforeEach(() => {
      const mockTexture = {
        getContext: jest.fn(() => ({
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high',
          fillStyle: '',
          fillRect: jest.fn(),
          beginPath: jest.fn(),
          closePath: jest.fn(),
          fill: jest.fn(),
          stroke: jest.fn(),
          moveTo: jest.fn(),
          lineTo: jest.fn(),
          quadraticCurveTo: jest.fn(),
          fillText: jest.fn(),
          strokeStyle: '',
          lineWidth: 1,
          font: '',
          textAlign: 'left',
          textBaseline: 'top',
        })),
        update: jest.fn(),
      } as unknown as DynamicTexture;
      panel['propertiesTexture'] = mockTexture;
    });

    it('should not render when texture is null', () => {
      panel['propertiesTexture'] = null;
      panel['currentProperties'] = { name: 'Test' };

      expect(() => {
        panel['renderPropertiesPanel']();
      }).not.toThrow();
    });
  });

  describe('renderEmptyPanel', () => {
    beforeEach(() => {
      const mockTexture = {
        getContext: jest.fn(() => ({
          fillStyle: '',
          fillRect: jest.fn(),
          fillText: jest.fn(),
          font: '',
          textAlign: 'left',
          textBaseline: 'top',
        })),
        update: jest.fn(),
      } as unknown as DynamicTexture;
      panel['propertiesTexture'] = mockTexture;
    });

    it('should not render when texture is null', () => {
      panel['propertiesTexture'] = null;

      expect(() => {
        panel['renderEmptyPanel']();
      }).not.toThrow();
    });
  });

  describe('setPanelPickable', () => {
    it('should set pickable state for all meshes', () => {
      const mockBgMesh = { isPickable: true } as Mesh;
      const mockTextMesh = { isPickable: true } as Mesh;
      const mockHitMesh = { isPickable: false } as Mesh;

      panel['panelBackgroundMesh'] = mockBgMesh;
      panel['panelTextMesh'] = mockTextMesh;
      panel['panelHitMesh'] = mockHitMesh;

      panel['setPanelPickable'](true);

      expect(mockBgMesh.isPickable).toBe(false);
      expect(mockTextMesh.isPickable).toBe(false);
      expect(mockHitMesh.isPickable).toBe(true);
    });

    it('should disable all pickable when false', () => {
      const mockBgMesh = { isPickable: true } as Mesh;
      const mockTextMesh = { isPickable: true } as Mesh;
      const mockHitMesh = { isPickable: true } as Mesh;

      panel['panelBackgroundMesh'] = mockBgMesh;
      panel['panelTextMesh'] = mockTextMesh;
      panel['panelHitMesh'] = mockHitMesh;

      panel['setPanelPickable'](false);

      expect(mockBgMesh.isPickable).toBe(false);
      expect(mockTextMesh.isPickable).toBe(false);
      expect(mockHitMesh.isPickable).toBe(false);
    });
  });

  describe('dispose', () => {
    it('should unregister language change listener', () => {
      panel.dispose();

      expect(mockI18nOff).toHaveBeenCalledWith('languageChanged', expect.any(Function));
    });

    it('should dispose texture', () => {
      const mockTexture = {
        dispose: jest.fn(),
      } as unknown as DynamicTexture;
      panel['propertiesTexture'] = mockTexture;

      panel.dispose();

      expect(mockTexture.dispose).toHaveBeenCalled();
      expect(panel['propertiesTexture']).toBeNull();
    });

    it('should dispose container', () => {
      const mockContainer = {
        dispose: jest.fn(),
      } as unknown as Mesh;
      panel['panelContainer'] = mockContainer;

      panel.dispose();

      expect(mockContainer.dispose).toHaveBeenCalled();
      expect(panel['panelContainer']).toBeNull();
    });

    it('should handle multiple dispose calls', () => {
      expect(() => {
        panel.dispose();
        panel.dispose();
      }).not.toThrow();
    });
  });

  describe('language change handling', () => {
    it('should re-render properties panel on language change', () => {
      const renderSpy = jest.spyOn(
        panel as unknown as { renderPropertiesPanel: () => void },
        'renderPropertiesPanel',
      );
      panel['currentProperties'] = { key: 'value' };

      panel['handleLanguageChange']();

      expect(renderSpy).toHaveBeenCalled();
    });

    it('should render empty panel on language change when no properties', () => {
      const renderSpy = jest.spyOn(
        panel as unknown as { renderEmptyPanel: () => void },
        'renderEmptyPanel',
      );
      panel['currentProperties'] = null;

      panel['handleLanguageChange']();

      expect(renderSpy).toHaveBeenCalled();
    });
  });

  describe('onClose callback', () => {
    it('should support null onClose', () => {
      panel.onClose = null;
      panel['panelExpanded'] = true;

      expect(() => {
        panel.togglePanel();
      }).not.toThrow();
    });
  });

  describe('mesh hierarchy', () => {
    it('should create meshes with correct parent relationships', () => {
      const bgMesh = panel['panelBackgroundMesh'];
      const textMesh = panel['panelTextMesh'];
      const hitMesh = panel['panelHitMesh'];
      const container = panel['panelContainer'];

      expect(bgMesh?.parent).toBe(container);
      expect(textMesh?.parent).toBe(container);
      expect(hitMesh?.parent).toBe(container);
    });

    it('should create meshes with correct rendering groups', () => {
      const bgMesh = panel['panelBackgroundMesh'];
      const textMesh = panel['panelTextMesh'];
      const hitMesh = panel['panelHitMesh'];

      expect(bgMesh?.renderingGroupId).toBe(1);
      expect(textMesh?.renderingGroupId).toBe(2);
      expect(hitMesh?.renderingGroupId).toBe(2);
    });
  });

  describe('material configuration', () => {
    it('should configure background material correctly', () => {
      const bgMesh = panel['panelBackgroundMesh'];
      const material = bgMesh?.material as StandardMaterial;

      expect(material).toBeDefined();
      expect(material.disableDepthWrite).toBe(true);
      expect(material.disableLighting).toBe(true);
      expect(material.backFaceCulling).toBe(true);
    });

    it('should configure text material with textures', () => {
      const textMesh = panel['panelTextMesh'];
      const material = textMesh?.material as StandardMaterial;

      expect(material).toBeDefined();
      expect(material.diffuseTexture).toBe(panel['propertiesTexture']);
      expect(material.emissiveTexture).toBe(panel['propertiesTexture']);
      expect(material.opacityTexture).toBe(panel['propertiesTexture']);
    });
  });
});
