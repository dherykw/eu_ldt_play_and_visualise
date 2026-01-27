// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Color3, StandardMaterial, Texture, Scene } from '@babylonjs/core';
import { BuildingAOMaterial } from '../../../../../src/xr/core/materials/BuildingMaterial';

describe('BuildingAOMaterial', () => {
  let mockScene: Scene;

  beforeEach(() => {
    jest.clearAllMocks();
    mockScene = {} as Scene;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a StandardMaterial with correct name', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(StandardMaterial).toHaveBeenCalledWith('buildingAO', mockScene);
      expect(material).toBeDefined();
      expect(material.name).toBe('buildingAO');
    });

    it('should set diffuseColor to the correct RGB value', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(Color3).toHaveBeenCalledWith(0.62, 0.66, 0.75);
      expect(material.diffuseColor).toBeDefined();
      expect(material.diffuseColor.r).toBeCloseTo(0.62, 2);
      expect(material.diffuseColor.g).toBeCloseTo(0.66, 2);
      expect(material.diffuseColor.b).toBeCloseTo(0.75, 2);
    });

    it('should set specularColor to black', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.specularColor).toBeDefined();
      expect(material.specularColor.r).toBe(0);
      expect(material.specularColor.g).toBe(0);
      expect(material.specularColor.b).toBe(0);
    });

    it('should create AO texture with correct path', () => {
      BuildingAOMaterial.create(mockScene);

      expect(Texture).toHaveBeenCalledWith(
        'assets/textures/vertical-ao.png',
        mockScene,
        true,
        false,
        Texture.NEAREST_SAMPLINGMODE,
      );
    });

    it('should create texture with noMipmap enabled', () => {
      BuildingAOMaterial.create(mockScene);

      const textureCall = (Texture as unknown as jest.Mock).mock.calls[0];
      expect(textureCall[2]).toBe(true);
    });

    it('should create texture with invertY disabled', () => {
      BuildingAOMaterial.create(mockScene);

      const textureCall = (Texture as unknown as jest.Mock).mock.calls[0];
      expect(textureCall[3]).toBe(false);
    });

    it('should create texture with NEAREST_SAMPLINGMODE', () => {
      BuildingAOMaterial.create(mockScene);

      const textureCall = (Texture as unknown as jest.Mock).mock.calls[0];
      expect(textureCall[4]).toBe(Texture.NEAREST_SAMPLINGMODE);
    });

    it('should set ambientTexture on material', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.ambientTexture).toBeDefined();
    });

    it('should return a StandardMaterial instance', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material).toBeDefined();
      expect(material.name).toBe('buildingAO');
      expect(material.diffuseColor).toBeDefined();
      expect(material.specularColor).toBeDefined();
    });
  });

  describe('material properties', () => {
    it('should have all required properties set', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.diffuseColor).toBeDefined();
      expect(material.specularColor).toBeDefined();
      expect(material.ambientTexture).toBeDefined();
    });

    it('should create consistent materials for the same scene', () => {
      const material1 = BuildingAOMaterial.create(mockScene);
      const material2 = BuildingAOMaterial.create(mockScene);

      expect(material1.name).toBe(material2.name);
      expect(material1.diffuseColor.r).toBe(material2.diffuseColor.r);
      expect(material1.diffuseColor.g).toBe(material2.diffuseColor.g);
      expect(material1.diffuseColor.b).toBe(material2.diffuseColor.b);
    });
  });

  describe('color values', () => {
    it('should use RGB values in valid range (0-1)', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.diffuseColor.r).toBeGreaterThanOrEqual(0);
      expect(material.diffuseColor.r).toBeLessThanOrEqual(1);
      expect(material.diffuseColor.g).toBeGreaterThanOrEqual(0);
      expect(material.diffuseColor.g).toBeLessThanOrEqual(1);
      expect(material.diffuseColor.b).toBeGreaterThanOrEqual(0);
      expect(material.diffuseColor.b).toBeLessThanOrEqual(1);
    });

    it('should create a blue-grey diffuse color', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.diffuseColor.b).toBeGreaterThan(material.diffuseColor.r);
      expect(material.diffuseColor.b).toBeGreaterThan(material.diffuseColor.g);
    });

    it('should have black specular color', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.specularColor.r).toBe(0);
      expect(material.specularColor.g).toBe(0);
      expect(material.specularColor.b).toBe(0);
    });
  });

  describe('texture configuration', () => {
    it('should use vertical AO texture', () => {
      BuildingAOMaterial.create(mockScene);

      const textureCall = (Texture as unknown as jest.Mock).mock.calls[0];
      expect(textureCall[0]).toContain('vertical');
      expect(textureCall[0]).toContain('ao');
    });

    it('should use PNG texture format', () => {
      BuildingAOMaterial.create(mockScene);

      const textureCall = (Texture as unknown as jest.Mock).mock.calls[0];
      expect(textureCall[0]).toContain('.png');
    });

    it('should load texture from assets folder', () => {
      BuildingAOMaterial.create(mockScene);

      const textureCall = (Texture as unknown as jest.Mock).mock.calls[0];
      expect(textureCall[0]).toContain('assets/textures/');
    });
  });

  describe('edge cases', () => {
    it('should handle multiple scene instances', () => {
      const scene1 = {} as Scene;
      const scene2 = {} as Scene;

      const material1 = BuildingAOMaterial.create(scene1);
      const material2 = BuildingAOMaterial.create(scene2);

      expect(material1).toBeDefined();
      expect(material2).toBeDefined();
    });

    it('should create material with same name each time', () => {
      const material1 = BuildingAOMaterial.create(mockScene);
      const material2 = BuildingAOMaterial.create(mockScene);

      expect(material1.name).toBe('buildingAO');
      expect(material2.name).toBe('buildingAO');
    });

    it('should not throw when creating multiple materials', () => {
      expect(() => {
        BuildingAOMaterial.create(mockScene);
        BuildingAOMaterial.create(mockScene);
        BuildingAOMaterial.create(mockScene);
      }).not.toThrow();
    });

    it('should create new material instances each time', () => {
      BuildingAOMaterial.create(mockScene);
      BuildingAOMaterial.create(mockScene);

      expect(StandardMaterial).toHaveBeenCalledTimes(2);
    });
  });

  describe('static method behavior', () => {
    it('should be callable without instantiating the class', () => {
      expect(() => BuildingAOMaterial.create(mockScene)).not.toThrow();
    });

    it('should call StandardMaterial constructor once per invocation', () => {
      BuildingAOMaterial.create(mockScene);

      expect(StandardMaterial).toHaveBeenCalledTimes(1);
    });

    it('should call Color3 constructor for diffuse color', () => {
      BuildingAOMaterial.create(mockScene);

      expect(Color3).toHaveBeenCalledWith(0.62, 0.66, 0.75);
    });

    it('should call Texture constructor with correct arguments', () => {
      BuildingAOMaterial.create(mockScene);

      expect(Texture).toHaveBeenCalledWith(
        'assets/textures/vertical-ao.png',
        mockScene,
        true,
        false,
        Texture.NEAREST_SAMPLINGMODE,
      );
      expect(Texture).toHaveBeenCalledTimes(1);
    });
  });

  describe('integration', () => {
    it('should create a complete material ready for use', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.name).toBe('buildingAO');
      expect(material.diffuseColor).toBeDefined();
      expect(material.specularColor).toBeDefined();
      expect(material.ambientTexture).toBeDefined();
    });

    it('should configure material for building rendering', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.diffuseColor).toBeDefined();
      expect(material.specularColor.r).toBe(0);
      expect(material.specularColor.g).toBe(0);
      expect(material.specularColor.b).toBe(0);
      expect(material.ambientTexture).toBeDefined();
    });
  });

  describe('memory and performance', () => {
    it('should create only one texture per material', () => {
      BuildingAOMaterial.create(mockScene);

      expect(Texture).toHaveBeenCalledTimes(1);
    });

    it('should create necessary color instances', () => {
      const initialCalls = (Color3 as unknown as jest.Mock).mock.calls.length;

      BuildingAOMaterial.create(mockScene);

      expect((Color3 as unknown as jest.Mock).mock.calls.length).toBeGreaterThan(initialCalls);
    });

    it('should handle rapid successive calls', () => {
      expect(() => {
        for (let i = 0; i < 10; i++) {
          BuildingAOMaterial.create(mockScene);
        }
      }).not.toThrow();

      expect(StandardMaterial).toHaveBeenCalledTimes(10);
    });
  });

  describe('API usage verification', () => {
    it('should use correct Babylon.js API methods', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(StandardMaterial).toHaveBeenCalled();
      expect(Color3).toHaveBeenCalled();
      expect(Texture).toHaveBeenCalled();
      expect(material).toBeDefined();
    });

    it('should properly configure all material properties', () => {
      const material = BuildingAOMaterial.create(mockScene);

      expect(material.diffuseColor.r).toBeDefined();
      expect(material.diffuseColor.g).toBeDefined();
      expect(material.diffuseColor.b).toBeDefined();
      expect(material.specularColor.r).toBeDefined();
      expect(material.specularColor.g).toBeDefined();
      expect(material.specularColor.b).toBeDefined();
    });
  });
});
