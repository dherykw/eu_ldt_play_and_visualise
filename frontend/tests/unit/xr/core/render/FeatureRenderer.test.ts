// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Mesh, MeshBuilder, Vector3, TransformNode } from '@babylonjs/core';
import type { Scene } from '@babylonjs/core';
import FeatureRenderer from '../../../../../src/xr/core/render/FeatureRenderer';
import type FeatureMaterialFactory from '../../../../../src/xr/core/render/FeatureMaterialFactory';
import type CullingManager from '../../../../../src/xr/core/performance/CullingManager';
import type { GeoJSONMultiPolygon, GeoJSONPosition } from '../../../../../src/xr/core/geo/GeoTypes';

describe('FeatureRenderer', () => {
  let renderer: FeatureRenderer;
  let mockScene: Scene;
  let mockContentRoot: TransformNode;
  let mockMaterialFactory: jest.Mocked<FeatureMaterialFactory>;
  let mockCullingManager: jest.Mocked<CullingManager>;
  let mockObstacleMeshes: Mesh[];
  let mockToWorld: jest.Mock;
  let mockGetWorldOffset: jest.Mock;
  let mockSampleTerrainScaled: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {
      metadata: {},
    } as Scene;

    mockContentRoot = new TransformNode('root', mockScene);

    mockMaterialFactory = {
      getOrCreateMaterial: jest.fn().mockReturnValue({
        dispose: jest.fn(),
      }),
      getOrCreateTextMaterial: jest.fn().mockReturnValue({
        dispose: jest.fn(),
      }),
    } as unknown as jest.Mocked<FeatureMaterialFactory>;

    mockCullingManager = {
      registerMesh: jest.fn(),
      unregisterMesh: jest.fn(),
    } as unknown as jest.Mocked<CullingManager>;

    mockObstacleMeshes = [];

    mockToWorld = jest.fn((lon: number, lat: number) => new Vector3(lon * 100, 0, lat * 100));

    mockGetWorldOffset = jest.fn().mockReturnValue(null);

    mockSampleTerrainScaled = jest.fn().mockReturnValue(0);

    renderer = new FeatureRenderer({
      scene: mockScene,
      contentRoot: mockContentRoot,
      materialFactory: mockMaterialFactory,
      cullingManager: mockCullingManager,
      obstacleMeshes: mockObstacleMeshes,
      toWorld: mockToWorld,
      getWorldOffset: mockGetWorldOffset,
      sampleTerrainScaled: mockSampleTerrainScaled,
      textElevationBoost: 1,
      textSizeScale: 1,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with provided options', () => {
      expect(renderer).toBeDefined();
      expect(renderer).toBeInstanceOf(FeatureRenderer);
    });

    it('should work without contentRoot', () => {
      const rendererNoRoot = new FeatureRenderer({
        scene: mockScene,
        contentRoot: null,
        materialFactory: mockMaterialFactory,
        cullingManager: mockCullingManager,
        obstacleMeshes: mockObstacleMeshes,
        toWorld: mockToWorld,
        getWorldOffset: mockGetWorldOffset,
        sampleTerrainScaled: mockSampleTerrainScaled,
        textElevationBoost: 1,
        textSizeScale: 1,
      });

      expect(rendererNoRoot).toBeDefined();
    });
  });

  describe('drawPointSphere', () => {
    const validCoord: GeoJSONPosition = [0, 0];
    const lon0 = 0;
    const lat0 = 0;
    const radiusMeters = 10;
    const elevationMeters = 5;
    const colorHex = '#FF0000';

    beforeEach(() => {
      (MeshBuilder.CreateSphere as jest.Mock).mockReturnValue({
        position: new Vector3(0, 0, 0),
        metadata: null,
        parent: null,
        material: null,
      } as unknown as Mesh);
    });

    it('should create a sphere mesh', () => {
      const mesh = renderer.drawPointSphere(
        validCoord,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(mesh).not.toBeNull();
      expect(MeshBuilder.CreateSphere).toHaveBeenCalled();
    });

    it('should return null for invalid coordinates', () => {
      const result = renderer.drawPointSphere(
        null as unknown as GeoJSONPosition,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(result).toBeNull();
    });

    it('should return null for empty coordinate array', () => {
      const result = renderer.drawPointSphere(
        [] as unknown as GeoJSONPosition,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(result).toBeNull();
    });

    it('should return null for coordinate with less than 2 elements', () => {
      const result = renderer.drawPointSphere(
        [0] as unknown as GeoJSONPosition,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(result).toBeNull();
    });

    it('should set parent to contentRoot', () => {
      const mesh = renderer.drawPointSphere(
        validCoord,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.parent).toBe(mockContentRoot);
    });

    it('should apply material from factory', () => {
      renderer.drawPointSphere(validCoord, lon0, lat0, radiusMeters, elevationMeters, colorHex);

      expect(mockMaterialFactory.getOrCreateMaterial).toHaveBeenCalledWith(colorHex);
    });

    it('should set sphere position', () => {
      const mesh = renderer.drawPointSphere(
        validCoord,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.position.set).toHaveBeenCalled();
    });

    it('should calculate correct Y position with elevation and radius', () => {
      mockSampleTerrainScaled.mockReturnValue(100);
      const mesh = renderer.drawPointSphere(
        validCoord,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      // baseY (100) + radius (10) + elevation (5) = 115
      expect(mesh?.position.set).toHaveBeenCalledWith(expect.any(Number), 115, expect.any(Number));
    });

    it('should handle negative elevation', () => {
      const mesh = renderer.drawPointSphere(validCoord, lon0, lat0, radiusMeters, -10, colorHex);

      // Elevation is clamped to 0 via Math.max(0, elevationMeters)
      expect(mesh?.position.set).toHaveBeenCalledWith(expect.any(Number), 10, expect.any(Number));
    });

    it('should store metadata', () => {
      const mesh = renderer.drawPointSphere(
        validCoord,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.metadata).toBeDefined();
      expect(mesh?.metadata.xrSphereBaseRadius).toBe(radiusMeters);
      expect(mesh?.metadata.xrSphereRadius).toBe(radiusMeters);
    });

    it('should register mesh with culling manager', () => {
      renderer.drawPointSphere(validCoord, lon0, lat0, radiusMeters, elevationMeters, colorHex);

      expect(mockCullingManager.registerMesh).toHaveBeenCalled();
    });

    it('should add mesh to obstacle array', () => {
      const initialLength = mockObstacleMeshes.length;
      renderer.drawPointSphere(validCoord, lon0, lat0, radiusMeters, elevationMeters, colorHex);

      expect(mockObstacleMeshes.length).toBe(initialLength + 1);
    });

    it('should return null when toWorld returns non-finite coordinates', () => {
      mockToWorld.mockReturnValue(new Vector3(Number.POSITIVE_INFINITY, 0, 0));

      const result = renderer.drawPointSphere(
        validCoord,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(result).toBeNull();
    });

    it('should handle world offset', () => {
      mockGetWorldOffset.mockReturnValue(new Vector3(100, 0, 200));

      const mesh = renderer.drawPointSphere(
        validCoord,
        lon0,
        lat0,
        radiusMeters,
        elevationMeters,
        colorHex,
      );

      expect(mesh).not.toBeNull();
    });
  });

  describe('drawTextBillboard', () => {
    const validCoord: GeoJSONPosition = [0, 0];
    const lon0 = 0;
    const lat0 = 0;
    const text = 'Test Label';
    const textSize = 16;
    const elevationMeters = 5;
    const colorHex = '#FFFFFF';

    beforeEach(() => {
      (MeshBuilder.CreatePlane as jest.Mock).mockReturnValue({
        position: new Vector3(0, 0, 0),
        billboardMode: 0,
        renderingGroupId: 0,
        alwaysSelectAsActiveMesh: false,
        isPickable: true,
        material: null,
        parent: null,
      } as unknown as Mesh);
    });

    it('should create a plane mesh', () => {
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(mesh).not.toBeNull();
      expect(MeshBuilder.CreatePlane).toHaveBeenCalled();
    });

    it('should return null for invalid coordinates', () => {
      const result = renderer.drawTextBillboard(
        null as unknown as GeoJSONPosition,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(result).toBeNull();
    });

    it('should return null when material factory returns null', () => {
      mockMaterialFactory.getOrCreateTextMaterial.mockReturnValue(null);

      const result = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(result).toBeNull();
    });

    it('should set parent to contentRoot', () => {
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.parent).toBe(mockContentRoot);
    });

    it('should apply text material from factory', () => {
      renderer.drawTextBillboard(validCoord, lon0, lat0, text, textSize, elevationMeters, colorHex);

      expect(mockMaterialFactory.getOrCreateTextMaterial).toHaveBeenCalledWith(
        text,
        textSize,
        colorHex,
      );
    });

    it('should set billboard mode to Y-axis', () => {
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.billboardMode).toBe(Mesh.BILLBOARDMODE_Y);
    });

    it('should set rendering group to 2', () => {
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.renderingGroupId).toBe(2);
    });

    it('should set alwaysSelectAsActiveMesh to true', () => {
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.alwaysSelectAsActiveMesh).toBe(true);
    });

    it('should set isPickable to false', () => {
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.isPickable).toBe(false);
    });

    it('should calculate width based on text length', () => {
      renderer.drawTextBillboard(validCoord, lon0, lat0, 'A', textSize, elevationMeters, colorHex);
      const shortTextCall = (MeshBuilder.CreatePlane as jest.Mock).mock.calls[0];

      (MeshBuilder.CreatePlane as jest.Mock).mockClear();

      renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        'ABCDEFGHIJ',
        textSize,
        elevationMeters,
        colorHex,
      );
      const longTextCall = (MeshBuilder.CreatePlane as jest.Mock).mock.calls[0];

      expect(longTextCall[1].width).toBeGreaterThan(shortTextCall[1].width);
    });

    it('should calculate position with text elevation boost', () => {
      mockSampleTerrainScaled.mockReturnValue(100);
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        elevationMeters,
        colorHex,
      );

      expect(mesh?.position.set).toHaveBeenCalled();
      const yPos = (mesh?.position.set as jest.Mock).mock.calls[0][1];
      expect(yPos).toBeGreaterThan(100); // baseY + elevation + textElevationBoost + height offset
    });

    it('should scale size based on text size', () => {
      renderer.drawTextBillboard(validCoord, lon0, lat0, text, 64, elevationMeters, colorHex);
      const largeTextCall = (MeshBuilder.CreatePlane as jest.Mock).mock.calls[0];

      (MeshBuilder.CreatePlane as jest.Mock).mockClear();

      renderer.drawTextBillboard(validCoord, lon0, lat0, text, 16, elevationMeters, colorHex);
      const smallTextCall = (MeshBuilder.CreatePlane as jest.Mock).mock.calls[0];

      expect(largeTextCall[1].width).toBeGreaterThan(smallTextCall[1].width);
    });

    it('should register mesh with culling manager', () => {
      renderer.drawTextBillboard(validCoord, lon0, lat0, text, textSize, elevationMeters, colorHex);

      expect(mockCullingManager.registerMesh).toHaveBeenCalled();
    });

    it('should add mesh to obstacle array', () => {
      const initialLength = mockObstacleMeshes.length;
      renderer.drawTextBillboard(validCoord, lon0, lat0, text, textSize, elevationMeters, colorHex);

      expect(mockObstacleMeshes.length).toBe(initialLength + 1);
    });

    it('should enforce minimum width', () => {
      renderer.drawTextBillboard(validCoord, lon0, lat0, '', textSize, elevationMeters, colorHex);

      const call = (MeshBuilder.CreatePlane as jest.Mock).mock.calls[0];
      expect(call[1].width).toBeGreaterThanOrEqual(2.5);
    });

    it('should handle negative elevation', () => {
      mockSampleTerrainScaled.mockReturnValue(100);
      const mesh = renderer.drawTextBillboard(
        validCoord,
        lon0,
        lat0,
        text,
        textSize,
        -10,
        colorHex,
      );

      const yPos = (mesh?.position.set as jest.Mock).mock.calls[0][1];
      expect(yPos).toBeGreaterThanOrEqual(100); // Should not go below terrain
    });
  });

  describe('drawExtruded', () => {
    const lon0 = 0;
    const lat0 = 0;
    const height = 50;
    const colorHex = '#00FF00';

    it('should create extruded mesh from polygon', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(result).not.toBeNull();
      expect(result?.mesh).toBeDefined();
      expect(result?.center).toBeDefined();
      expect(result?.bbox).toBeDefined();
    });

    it('should return null for empty coordinates', () => {
      const coords: GeoJSONMultiPolygon = [];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(result).toBeNull();
    });

    it('should return null for polygon with less than 3 points', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
          ],
        ],
      ];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(result).toBeNull();
    });

    it('should calculate correct bounding box', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [10, 0],
            [10, 10],
            [0, 10],
            [0, 0],
          ],
        ],
      ];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(result?.bbox).toBeDefined();
      expect(result?.bbox.minX).toBeDefined();
      expect(result?.bbox.maxX).toBeDefined();
      expect(result?.bbox.minZ).toBeDefined();
      expect(result?.bbox.maxZ).toBeDefined();
    });

    it('should calculate center point', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [2, 0],
            [2, 2],
            [0, 2],
            [0, 0],
          ],
        ],
      ];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(result?.center).toBeDefined();
      expect(result?.center.x).toBeDefined();
      expect(result?.center.z).toBeDefined();
    });

    it('should apply material from factory', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ];

      renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(mockMaterialFactory.getOrCreateMaterial).toHaveBeenCalledWith(colorHex);
    });

    it('should set parent to contentRoot', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(result?.mesh.parent).toBe(mockContentRoot);
    });

    it('should register mesh with culling manager', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ];

      renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(mockCullingManager.registerMesh).toHaveBeenCalled();
    });

    it('should add mesh to obstacle array', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ];

      const initialLength = mockObstacleMeshes.length;
      renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(mockObstacleMeshes.length).toBe(initialLength + 1);
    });

    it('should handle invalid coordinate entries', () => {
      const coords: GeoJSONMultiPolygon = [
        [[[0, 0], null as unknown as GeoJSONPosition, [1, 1], [0, 1], [0, 0]]],
      ];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      // Should still create mesh with valid coordinates
      expect(result).toBeDefined();
    });

    it('should use terrain sampling for base elevation', () => {
      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ];

      renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(mockSampleTerrainScaled).toHaveBeenCalled();
    });

    it('should handle polygon with many vertices', () => {
      const numVertices = 20;
      const polygon: GeoJSONPosition[] = [];
      for (let i = 0; i < numVertices; i++) {
        const angle = (i / numVertices) * 2 * Math.PI;
        polygon.push([Math.cos(angle), Math.sin(angle)]);
      }
      polygon.push(polygon[0]); // Close polygon

      const coords: GeoJSONMultiPolygon = [[polygon]];

      const result = renderer.drawExtruded(coords, lon0, lat0, height, colorHex);

      expect(result).not.toBeNull();
      expect(result?.mesh).toBeDefined();
    });
  });

  describe('integration', () => {
    it('should handle multiple draws without conflicts', () => {
      const coord: GeoJSONPosition = [0, 0];

      renderer.drawPointSphere(coord, 0, 0, 10, 5, '#FF0000');
      renderer.drawTextBillboard(coord, 0, 0, 'Test', 16, 5, '#FFFFFF');

      const coords: GeoJSONMultiPolygon = [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ];
      renderer.drawExtruded(coords, 0, 0, 50, '#00FF00');

      expect(mockObstacleMeshes.length).toBe(3);
      expect(mockCullingManager.registerMesh).toHaveBeenCalledTimes(3);
    });

    it('should handle world offset consistently', () => {
      mockGetWorldOffset.mockReturnValue(new Vector3(1000, 0, 1000));

      const coord: GeoJSONPosition = [0, 0];
      const sphere = renderer.drawPointSphere(coord, 0, 0, 10, 5, '#FF0000');
      const text = renderer.drawTextBillboard(coord, 0, 0, 'Test', 16, 5, '#FFFFFF');

      expect(sphere).not.toBeNull();
      expect(text).not.toBeNull();
    });

    it('should handle custom text elevation and scale', () => {
      const customRenderer = new FeatureRenderer({
        scene: mockScene,
        contentRoot: mockContentRoot,
        materialFactory: mockMaterialFactory,
        cullingManager: mockCullingManager,
        obstacleMeshes: [],
        toWorld: mockToWorld,
        getWorldOffset: mockGetWorldOffset,
        sampleTerrainScaled: mockSampleTerrainScaled,
        textElevationBoost: 5,
        textSizeScale: 2,
      });

      const coord: GeoJSONPosition = [0, 0];
      const mesh = customRenderer.drawTextBillboard(coord, 0, 0, 'Test', 16, 5, '#FFFFFF');

      expect(mesh).not.toBeNull();
    });
  });
});
