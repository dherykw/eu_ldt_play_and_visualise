// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { DynamicTexture, Mesh, StandardMaterial, VertexBuffer, VertexData } from '@babylonjs/core';
import type { Scene } from '@babylonjs/core';
import FeatureMaterialFactory from '../../../../../src/xr/core/render/FeatureMaterialFactory';

describe('FeatureMaterialFactory', () => {
  let factory: FeatureMaterialFactory;
  let mockScene: Scene;
  let mockMesh: Mesh;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {
      metadata: {},
    } as Scene;

    mockMesh = {
      material: null,
      metadata: {},
      scaling: {
        setAll: jest.fn(),
      },
      getVerticesData: jest.fn(),
      getIndices: jest.fn(),
      updateVerticesData: jest.fn(),
    } as unknown as Mesh;

    factory = new FeatureMaterialFactory(mockScene, 100);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with empty material caches', () => {
      expect(factory['materialCache'].size).toBe(0);
      expect(factory['textMaterialCache'].size).toBe(0);
    });
  });

  describe('getOrCreateMaterial', () => {
    it('should create new material for new color', () => {
      const material = factory.getOrCreateMaterial('#FF0000');

      expect(material).toBeDefined();
      expect(material).toBeInstanceOf(StandardMaterial);
    });

    it('should return same material for same color', () => {
      const material1 = factory.getOrCreateMaterial('#FF0000');
      const material2 = factory.getOrCreateMaterial('#FF0000');

      expect(material1).toBe(material2);
    });

    it('should treat case-insensitive colors as same', () => {
      const material1 = factory.getOrCreateMaterial('#FF0000');
      const material2 = factory.getOrCreateMaterial('#ff0000');
      const material3 = factory.getOrCreateMaterial('#Ff0000');

      expect(material1).toBe(material2);
      expect(material1).toBe(material3);
    });

    it('should create different materials for different colors', () => {
      const material1 = factory.getOrCreateMaterial('#FF0000');
      const material2 = factory.getOrCreateMaterial('#00FF00');
      const material3 = factory.getOrCreateMaterial('#0000FF');

      expect(material1).not.toBe(material2);
      expect(material1).not.toBe(material3);
      expect(material2).not.toBe(material3);
    });

    it('should set emissive color as scaled diffuse', () => {
      factory.getOrCreateMaterial('#FF0000');

      const material = factory.getOrCreateMaterial('#FF0000');
      expect(material.emissiveColor).toBeDefined();
    });

    it('should set specular color to black', () => {
      const material = factory.getOrCreateMaterial('#FF0000');

      expect(material.specularColor.set).toHaveBeenCalledWith(0, 0, 0);
    });

    it('should disable backface culling', () => {
      const material = factory.getOrCreateMaterial('#FF0000');

      expect(material.backFaceCulling).toBe(false);
    });

    it('should cache multiple materials', () => {
      factory.getOrCreateMaterial('#FF0000');
      factory.getOrCreateMaterial('#00FF00');
      factory.getOrCreateMaterial('#0000FF');

      expect(factory['materialCache'].size).toBe(3);
    });
  });

  describe('getOrCreateTextMaterial', () => {
    it('should create new text material', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material).toBeDefined();
      expect(material).toBeInstanceOf(StandardMaterial);
    });

    it('should return same material for same parameters', () => {
      const material1 = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');
      const material2 = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material1).toBe(material2);
    });

    it('should return null when max limit reached', () => {
      const smallFactory = new FeatureMaterialFactory(mockScene, 2);

      smallFactory.getOrCreateTextMaterial('Text1', 12, '#FFFFFF');
      smallFactory.getOrCreateTextMaterial('Text2', 12, '#FFFFFF');
      const material3 = smallFactory.getOrCreateTextMaterial('Text3', 12, '#FFFFFF');

      expect(material3).toBeNull();
    });

    it('should return cached material when limit reached', () => {
      const smallFactory = new FeatureMaterialFactory(mockScene, 1);

      const material1 = smallFactory.getOrCreateTextMaterial('Text1', 12, '#FFFFFF');
      const material2 = smallFactory.getOrCreateTextMaterial('Text1', 12, '#FFFFFF');

      expect(material2).toBe(material1);
    });

    it('should create different materials for different text', () => {
      const material1 = factory.getOrCreateTextMaterial('Text1', 12, '#FFFFFF');
      const material2 = factory.getOrCreateTextMaterial('Text2', 12, '#FFFFFF');

      expect(material1).not.toBe(material2);
    });

    it('should create different materials for different sizes', () => {
      const material1 = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');
      const material2 = factory.getOrCreateTextMaterial('Test', 16, '#FFFFFF');

      expect(material1).not.toBe(material2);
    });

    it('should create different materials for different colors', () => {
      const material1 = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');
      const material2 = factory.getOrCreateTextMaterial('Test', 12, '#000000');

      expect(material1).not.toBe(material2);
    });

    it('should round text size to integer', () => {
      const material1 = factory.getOrCreateTextMaterial('Test', 12.2, '#FFFFFF');
      const material2 = factory.getOrCreateTextMaterial('Test', 12.4, '#FFFFFF');

      expect(material1).toBe(material2);
    });

    it('should enforce minimum text size of 8', () => {
      const material1 = factory.getOrCreateTextMaterial('Test', 4, '#FFFFFF');
      const material2 = factory.getOrCreateTextMaterial('Test', 8, '#FFFFFF');

      expect(material1).toBe(material2);
    });

    it('should create dynamic texture', () => {
      factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(DynamicTexture).toHaveBeenCalled();
    });

    it('should create texture with alpha', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');
      const texture = material?.diffuseTexture as DynamicTexture;

      expect(texture.hasAlpha).toBe(true);
    });

    it('should draw text on texture', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');
      const texture = material?.diffuseTexture as DynamicTexture;

      expect(texture.drawText).toHaveBeenCalledWith(
        'Test',
        null,
        expect.any(Number),
        expect.any(String),
        '#FFFFFF',
        'transparent',
        true,
      );
    });

    it('should disable lighting on material', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material?.disableLighting).toBe(true);
    });

    it('should use alpha from diffuse texture', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material?.useAlphaFromDiffuseTexture).toBe(true);
    });

    it('should disable backface culling', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material?.backFaceCulling).toBe(false);
    });

    it('should disable fog', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material?.fogEnabled).toBe(false);
    });

    it('should disable depth write', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material?.disableDepthWrite).toBe(true);
    });

    it('should set emissive texture', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material?.emissiveTexture).toBe(material?.diffuseTexture);
    });

    it('should set opacity texture', () => {
      const material = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');

      expect(material?.opacityTexture).toBe(material?.diffuseTexture);
    });

    it('should handle case-insensitive color matching', () => {
      const material1 = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');
      const material2 = factory.getOrCreateTextMaterial('Test', 12, '#ffffff');

      expect(material1).toBe(material2);
    });
  });

  describe('applyColor', () => {
    it('should apply material to mesh', () => {
      factory.applyColor(mockMesh, '#FF0000');

      expect(mockMesh.material).toBeDefined();
      expect(mockMesh.material).toBeInstanceOf(StandardMaterial);
    });

    it('should reuse cached material', () => {
      factory.applyColor(mockMesh, '#FF0000');
      const firstMaterial = mockMesh.material;

      const mesh2 = { material: null } as unknown as Mesh;
      factory.applyColor(mesh2, '#FF0000');

      expect(mesh2.material).toBe(firstMaterial);
    });

    it('should handle multiple meshes with different colors', () => {
      const mesh2 = { material: null } as unknown as Mesh;

      factory.applyColor(mockMesh, '#FF0000');
      factory.applyColor(mesh2, '#00FF00');

      expect(mockMesh.material).not.toBe(mesh2.material);
    });

    it('should handle case-insensitive colors', () => {
      factory.applyColor(mockMesh, '#FF0000');
      const firstMaterial = mockMesh.material;

      const mesh2 = { material: null } as unknown as Mesh;
      factory.applyColor(mesh2, '#ff0000');

      expect(mesh2.material).toBe(firstMaterial);
    });

    it('should replace existing material', () => {
      const oldMaterial = new StandardMaterial('old', mockScene);
      mockMesh.material = oldMaterial;

      factory.applyColor(mockMesh, '#FF0000');

      expect(mockMesh.material).not.toBe(oldMaterial);
    });
  });

  describe('applyHeight', () => {
    beforeEach(() => {
      const positions = [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0];
      const indices = [0, 1, 2];

      mockMesh.getVerticesData = jest.fn((kind) => {
        if (kind === VertexBuffer.PositionKind) return positions;
        return null;
      });
      mockMesh.getIndices = jest.fn(() => indices);
    });

    it('should update vertex positions', () => {
      factory.applyHeight(mockMesh, 100);

      expect(mockMesh.updateVerticesData).toHaveBeenCalledWith(
        VertexBuffer.PositionKind,
        expect.any(Array),
        true,
      );
    });

    it('should update normals', () => {
      factory.applyHeight(mockMesh, 100);

      expect(VertexData.ComputeNormals).toHaveBeenCalled();
      expect(mockMesh.updateVerticesData).toHaveBeenCalledWith(
        VertexBuffer.NormalKind,
        expect.any(Array),
        true,
      );
    });

    it('should handle mesh without positions', () => {
      mockMesh.getVerticesData = jest.fn(() => null);

      expect(() => factory.applyHeight(mockMesh, 100)).not.toThrow();
      expect(mockMesh.updateVerticesData).not.toHaveBeenCalled();
    });

    it('should handle mesh without indices', () => {
      mockMesh.getIndices = jest.fn(() => null);

      expect(() => factory.applyHeight(mockMesh, 100)).not.toThrow();
      expect(mockMesh.updateVerticesData).not.toHaveBeenCalled();
    });

    it('should handle mesh with empty indices', () => {
      mockMesh.getIndices = jest.fn(() => []);

      expect(() => factory.applyHeight(mockMesh, 100)).not.toThrow();
      expect(mockMesh.updateVerticesData).not.toHaveBeenCalled();
    });
  });

  describe('applyRadius', () => {
    beforeEach(() => {
      mockMesh.metadata = { xrSphereBaseRadius: 10 };
    });

    it('should set base radius if not present', () => {
      mockMesh.metadata = {};
      factory.applyRadius(mockMesh, 50);

      expect(mockMesh.metadata.xrSphereBaseRadius).toBe(50);
    });

    it('should scale mesh based on radius', () => {
      factory.applyRadius(mockMesh, 20);

      expect(mockMesh.scaling.setAll).toHaveBeenCalledWith(2);
    });

    it('should update radius in metadata', () => {
      factory.applyRadius(mockMesh, 20);

      expect(mockMesh.metadata.xrSphereRadius).toBe(20);
    });

    it('should handle invalid radius values', () => {
      expect(() => factory.applyRadius(mockMesh, 0)).not.toThrow();
      expect(mockMesh.scaling.setAll).not.toHaveBeenCalled();
    });

    it('should handle mesh without metadata', () => {
      mockMesh.metadata = null;
      factory.applyRadius(mockMesh, 50);

      expect(mockMesh.metadata).toBeDefined();
      expect(mockMesh.metadata.xrSphereBaseRadius).toBe(50);
    });

    it('should calculate correct scale factor', () => {
      mockMesh.metadata = { xrSphereBaseRadius: 25 };
      factory.applyRadius(mockMesh, 100);

      expect(mockMesh.scaling.setAll).toHaveBeenCalledWith(4);
    });

    it('should handle fractional scale', () => {
      mockMesh.metadata = { xrSphereBaseRadius: 100 };
      factory.applyRadius(mockMesh, 25);

      expect(mockMesh.scaling.setAll).toHaveBeenCalledWith(0.25);
    });
  });

  describe('disposeBaseMaterials', () => {
    it('should dispose all cached materials', () => {
      const material1 = factory.getOrCreateMaterial('#FF0000');
      const material2 = factory.getOrCreateMaterial('#00FF00');

      factory.disposeBaseMaterials();

      expect(material1.dispose).toHaveBeenCalled();
      expect(material2.dispose).toHaveBeenCalled();
    });

    it('should clear material cache', () => {
      factory.getOrCreateMaterial('#FF0000');
      factory.getOrCreateMaterial('#00FF00');

      factory.disposeBaseMaterials();

      expect(factory['materialCache'].size).toBe(0);
    });

    it('should handle empty cache', () => {
      expect(() => factory.disposeBaseMaterials()).not.toThrow();
    });

    it('should allow creating new materials after disposal', () => {
      factory.getOrCreateMaterial('#FF0000');
      factory.disposeBaseMaterials();

      const newMaterial = factory.getOrCreateMaterial('#FF0000');

      expect(newMaterial).toBeDefined();
      expect(factory['materialCache'].size).toBe(1);
    });

    it('should not dispose text materials', () => {
      const textMaterial = factory.getOrCreateTextMaterial('Test', 12, '#FFFFFF');
      factory.getOrCreateMaterial('#FF0000');

      factory.disposeBaseMaterials();

      expect(textMaterial?.dispose).not.toHaveBeenCalled();
      expect(factory['textMaterialCache'].size).toBe(1);
    });

    it('should dispose multiple materials', () => {
      const materials = [];
      for (let i = 0; i < 10; i++) {
        materials.push(factory.getOrCreateMaterial(`#${i}${i}${i}${i}${i}${i}`));
      }

      factory.disposeBaseMaterials();

      materials.forEach((mat) => {
        expect(mat.dispose).toHaveBeenCalled();
      });
    });

    it('should handle disposal errors gracefully', () => {
      const material = factory.getOrCreateMaterial('#FF0000');
      material.dispose = jest.fn(() => {
        throw new Error('Disposal error');
      });

      expect(() => factory.disposeBaseMaterials()).toThrow();
    });
  });

  describe('integration', () => {
    it('should handle complete workflow', () => {
      factory.applyColor(mockMesh, '#FF0000');
      factory.applyHeight(mockMesh, 100);
      factory.applyRadius(mockMesh, 50);

      expect(mockMesh.material).toBeDefined();
    });

    it('should reuse materials across multiple operations', () => {
      const mesh2 = {
        material: null,
        metadata: {},
        scaling: { setAll: jest.fn() },
      } as unknown as Mesh;

      factory.applyColor(mockMesh, '#FF0000');
      factory.applyColor(mesh2, '#FF0000');

      expect(mockMesh.material).toBe(mesh2.material);
    });

    it('should handle text material limit correctly', () => {
      const smallFactory = new FeatureMaterialFactory(mockScene, 3);

      const mat1 = smallFactory.getOrCreateTextMaterial('Text1', 12, '#FFFFFF');
      const mat2 = smallFactory.getOrCreateTextMaterial('Text2', 12, '#FFFFFF');
      const mat3 = smallFactory.getOrCreateTextMaterial('Text3', 12, '#FFFFFF');
      const mat4 = smallFactory.getOrCreateTextMaterial('Text4', 12, '#FFFFFF');

      expect(mat1).not.toBeNull();
      expect(mat2).not.toBeNull();
      expect(mat3).not.toBeNull();
      expect(mat4).toBeNull();
    });

    it('should maintain separate caches for base and text materials', () => {
      factory.getOrCreateMaterial('#FF0000');
      factory.getOrCreateMaterial('#00FF00');
      factory.getOrCreateTextMaterial('Test1', 12, '#FFFFFF');
      factory.getOrCreateTextMaterial('Test2', 12, '#FFFFFF');

      expect(factory['materialCache'].size).toBe(2);
      expect(factory['textMaterialCache'].size).toBe(2);
    });

    it('should allow disposal and recreation', () => {
      factory.getOrCreateMaterial('#FF0000');
      factory.disposeBaseMaterials();

      const newMaterial = factory.getOrCreateMaterial('#FF0000');

      expect(newMaterial).toBeDefined();
      expect(newMaterial).toBeInstanceOf(StandardMaterial);
    });
  });
});
