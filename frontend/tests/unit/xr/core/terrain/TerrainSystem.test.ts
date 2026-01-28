// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Mesh, Scene, TransformNode } from '@babylonjs/core';
import TerrainSystem from '../../../../../src/xr/core/terrain/TerrainSystem';

jest.mock('../../../../../src/xr/core/terrain/TerrainHeightmapProvider', () => ({
  getTerrainHeightmap: jest.fn(),
}));

jest.mock('../../../../../src/xr/core/terrain/GroundWithMapTiles', () => ({
  createTerrainMapOverlay: jest.fn(),
}));

import * as TerrainHeightmapProvider from '../../../../../src/xr/core/terrain/TerrainHeightmapProvider';
import * as GroundWithMapTiles from '../../../../../src/xr/core/terrain/GroundWithMapTiles';

interface TerrainSystemPrivates {
  terrainMapOverlayRequestId: number;
  terrainMapOverlay: Mesh | null;
  terrainOffsetRaw: number | null;
}

describe('TerrainSystem', () => {
  let mockScene: Scene;
  let mockContentRoot: TransformNode;
  let mockObstacleMeshes: Mesh[];
  let mockGetWorldOffset: jest.Mock;
  let mockGetXRMode: jest.Mock;
  let mockEnsureSceneFog: jest.Mock;
  let mockOnPendingTileLoadDelta: jest.Mock;
  let mockOnPendingTileLoadCheck: jest.Mock;
  let mockOnFallbackToBasicFloor: jest.Mock;
  let terrainSystem: TerrainSystem;

  const mockHeightmapResult = {
    canvas: document.createElement('canvas'),
    heightData: new Float32Array([10, 20, 30, 40, 50, 60, 70, 80, 90]),
    width: 3,
    height: 3,
    metersPerPixel: 10,
    bounds: {
      minLon: 0,
      maxLon: 10,
      minLat: 0,
      maxLat: 10,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {
      dispose: jest.fn(),
      lights: [],
    } as unknown as Scene;

    mockContentRoot = {
      dispose: jest.fn(),
    } as unknown as TransformNode;

    mockObstacleMeshes = [];
    mockGetWorldOffset = jest.fn().mockReturnValue(null);
    mockGetXRMode = jest.fn().mockReturnValue('none');
    mockEnsureSceneFog = jest.fn();
    mockOnPendingTileLoadDelta = jest.fn();
    mockOnPendingTileLoadCheck = jest.fn();
    mockOnFallbackToBasicFloor = jest.fn();

    terrainSystem = new TerrainSystem({
      scene: mockScene,
      contentRoot: mockContentRoot,
      obstacleMeshes: mockObstacleMeshes,
      getWorldOffset: mockGetWorldOffset,
      getXRMode: mockGetXRMode,
      ensureSceneFog: mockEnsureSceneFog,
      onPendingTileLoadDelta: mockOnPendingTileLoadDelta,
      onPendingTileLoadCheck: mockOnPendingTileLoadCheck,
      onFallbackToBasicFloor: mockOnFallbackToBasicFloor,
      terrainHeightScale: 1.0,
    });
  });

  describe('constructor', () => {
    it('should initialize with null heightmap result', () => {
      expect(terrainSystem.getHeightmapResult()).toBeNull();
    });

    it('should initialize with null terrain mesh', () => {
      expect(terrainSystem.getTerrainMesh()).toBeNull();
    });

    it('should initialize with no terrain', () => {
      expect(terrainSystem.hasTerrain()).toBe(false);
    });
  });

  describe('getHeightmapResult and setHeightmapResult', () => {
    it('should set and get heightmap result', () => {
      terrainSystem.setHeightmapResult(mockHeightmapResult);
      expect(terrainSystem.getHeightmapResult()).toBe(mockHeightmapResult);
    });

    it('should allow setting to null', () => {
      terrainSystem.setHeightmapResult(mockHeightmapResult);
      terrainSystem.setHeightmapResult(null);
      expect(terrainSystem.getHeightmapResult()).toBeNull();
    });
  });

  describe('getTerrainMesh and setTerrainMesh', () => {
    it('should set and get terrain mesh', () => {
      const mockMesh = { dispose: jest.fn() } as unknown as Mesh;
      terrainSystem.setTerrainMesh(mockMesh);
      expect(terrainSystem.getTerrainMesh()).toBe(mockMesh);
    });

    it('should allow setting to null', () => {
      const mockMesh = { dispose: jest.fn() } as unknown as Mesh;
      terrainSystem.setTerrainMesh(mockMesh);
      terrainSystem.setTerrainMesh(null);
      expect(terrainSystem.getTerrainMesh()).toBeNull();
    });
  });

  describe('hasTerrain', () => {
    it('should return false when both heightmap and mesh are null', () => {
      expect(terrainSystem.hasTerrain()).toBe(false);
    });

    it('should return false when only heightmap is set', () => {
      terrainSystem.setHeightmapResult(mockHeightmapResult);
      expect(terrainSystem.hasTerrain()).toBe(false);
    });

    it('should return false when only mesh is set', () => {
      const mockMesh = { dispose: jest.fn() } as unknown as Mesh;
      terrainSystem.setTerrainMesh(mockMesh);
      expect(terrainSystem.hasTerrain()).toBe(false);
    });

    it('should return true when both heightmap and mesh are set', () => {
      const mockMesh = { dispose: jest.fn() } as unknown as Mesh;
      terrainSystem.setHeightmapResult(mockHeightmapResult);
      terrainSystem.setTerrainMesh(mockMesh);
      expect(terrainSystem.hasTerrain()).toBe(true);
    });
  });

  describe('invalidateMapOverlays', () => {
    it('should increment request ID', () => {
      const initialRequestId = (terrainSystem as unknown as TerrainSystemPrivates)
        .terrainMapOverlayRequestId;
      terrainSystem.invalidateMapOverlays();
      expect((terrainSystem as unknown as TerrainSystemPrivates).terrainMapOverlayRequestId).toBe(
        initialRequestId + 1,
      );
    });

    it('should dispose terrain map overlays', () => {
      const mockOverlay = {
        dispose: jest.fn(),
        isDisposed: jest.fn().mockReturnValue(false),
      } as unknown as Mesh;
      (terrainSystem as unknown as TerrainSystemPrivates).terrainMapOverlay = mockOverlay;

      terrainSystem.invalidateMapOverlays();
      expect(mockOverlay.dispose).toHaveBeenCalled();
    });
  });

  describe('disposeTerrain', () => {
    it('should dispose terrain mesh when it exists', () => {
      const mockMesh = {
        dispose: jest.fn(),
        isDisposed: jest.fn().mockReturnValue(false),
      } as unknown as Mesh;
      terrainSystem.setTerrainMesh(mockMesh);

      terrainSystem.disposeTerrain();
      expect(mockMesh.dispose).toHaveBeenCalled();
    });

    it('should set terrain mesh to null after disposal', () => {
      const mockMesh = {
        dispose: jest.fn(),
        isDisposed: jest.fn().mockReturnValue(false),
      } as unknown as Mesh;
      terrainSystem.setTerrainMesh(mockMesh);

      terrainSystem.disposeTerrain();
      expect(terrainSystem.getTerrainMesh()).toBeNull();
    });

    it('should set heightmap result to null', () => {
      terrainSystem.setHeightmapResult(mockHeightmapResult);
      terrainSystem.disposeTerrain();
      expect(terrainSystem.getHeightmapResult()).toBeNull();
    });

    it('should not throw when mesh is already disposed', () => {
      const mockMesh = {
        dispose: jest.fn().mockImplementation(() => {
          throw new Error('Already disposed');
        }),
        isDisposed: jest.fn().mockReturnValue(false),
      } as unknown as Mesh;
      terrainSystem.setTerrainMesh(mockMesh);

      expect(() => terrainSystem.disposeTerrain()).not.toThrow();
    });

    it('should not throw when no mesh exists', () => {
      expect(() => terrainSystem.disposeTerrain()).not.toThrow();
    });
  });

  describe('disposeAll', () => {
    it('should invalidate map overlays and dispose terrain', () => {
      const mockMesh = {
        dispose: jest.fn(),
        isDisposed: jest.fn().mockReturnValue(false),
      } as unknown as Mesh;
      terrainSystem.setTerrainMesh(mockMesh);
      terrainSystem.setHeightmapResult(mockHeightmapResult);

      terrainSystem.disposeAll();

      expect(terrainSystem.getTerrainMesh()).toBeNull();
      expect(terrainSystem.getHeightmapResult()).toBeNull();
    });
  });

  describe('sampleTerrainRaw', () => {
    beforeEach(() => {
      terrainSystem.setHeightmapResult(mockHeightmapResult);
    });

    it('should return null when no heightmap result exists', () => {
      terrainSystem.setHeightmapResult(null);
      const height = terrainSystem.sampleTerrainRaw(5, 5);
      expect(height).toBeNull();
    });

    it('should return null for coordinates outside bounds', () => {
      expect(terrainSystem.sampleTerrainRaw(-5, 5)).toBeNull();
      expect(terrainSystem.sampleTerrainRaw(15, 5)).toBeNull();
      expect(terrainSystem.sampleTerrainRaw(5, -5)).toBeNull();
      expect(terrainSystem.sampleTerrainRaw(5, 15)).toBeNull();
    });

    it('should return height value for valid coordinates', () => {
      const height = terrainSystem.sampleTerrainRaw(5, 5);
      expect(height).not.toBeNull();
      expect(typeof height).toBe('number');
    });

    it('should interpolate height values correctly', () => {
      const height = terrainSystem.sampleTerrainRaw(5, 5);
      expect(height).toBeGreaterThanOrEqual(10);
      expect(height).toBeLessThanOrEqual(90);
    });
  });

  describe('sampleTerrainScaled', () => {
    beforeEach(() => {
      terrainSystem.setHeightmapResult(mockHeightmapResult);
      (terrainSystem as unknown as TerrainSystemPrivates).terrainOffsetRaw = 50;
    });

    it('should return 0 when no heightmap result exists', () => {
      terrainSystem.setHeightmapResult(null);
      expect(terrainSystem.sampleTerrainScaled(5, 5)).toBe(0);
    });

    it('should return 0 when terrain offset is null', () => {
      (terrainSystem as unknown as TerrainSystemPrivates).terrainOffsetRaw = null;
      expect(terrainSystem.sampleTerrainScaled(5, 5)).toBe(0);
    });

    it('should apply height scale to raw height', () => {
      const scaled = terrainSystem.sampleTerrainScaled(5, 5);
      expect(typeof scaled).toBe('number');
    });
  });

  describe('buildTerrain', () => {
    const mockGeoJSON = {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          geometry: {
            type: 'Point' as const,
            coordinates: [0, 0],
          },
          properties: {},
        },
      ],
    };

    beforeEach(() => {
      (TerrainHeightmapProvider.getTerrainHeightmap as jest.Mock).mockResolvedValue(
        mockHeightmapResult,
      );
      (GroundWithMapTiles.createTerrainMapOverlay as jest.Mock).mockResolvedValue(null);
    });

    it('should do nothing when geojson has no features', async () => {
      await terrainSystem.buildTerrain({ type: 'FeatureCollection', features: [] }, 0, 0);
      expect(TerrainHeightmapProvider.getTerrainHeightmap).not.toHaveBeenCalled();
    });

    it('should load heightmap when features exist', async () => {
      await terrainSystem.buildTerrain(mockGeoJSON, 0, 0);
      expect(TerrainHeightmapProvider.getTerrainHeightmap).toHaveBeenCalledWith(mockGeoJSON);
    });

    it('should call fallback when error occurs', async () => {
      (TerrainHeightmapProvider.getTerrainHeightmap as jest.Mock).mockRejectedValue(
        new Error('Failed'),
      );
      await terrainSystem.buildTerrain(mockGeoJSON, 0, 0);
      expect(mockOnFallbackToBasicFloor).toHaveBeenCalled();
    });
  });

  describe('createFloorOverlays', () => {
    const mockOptions = {
      bounds: { minLon: 0, maxLon: 10, minLat: 0, maxLat: 10 },
      worldCenterXZ: { x: 0, z: 0 },
      worldSizeMeters: { width: 100, height: 100 },
    };

    beforeEach(() => {
      (GroundWithMapTiles.createTerrainMapOverlay as jest.Mock).mockResolvedValue(null);
    });

    it('should create map overlays with provided options', () => {
      terrainSystem.createFloorOverlays(mockOptions);
      expect(GroundWithMapTiles.createTerrainMapOverlay).toHaveBeenCalled();
    });

    it('should apply special settings in AR mode with skip tile filters', () => {
      mockGetXRMode.mockReturnValue('ar');
      terrainSystem.createFloorOverlays(mockOptions);
      expect(GroundWithMapTiles.createTerrainMapOverlay).toHaveBeenCalledWith(
        expect.objectContaining({
          rasterScale: 1,
          skipMaxTilesLimit: true,
        }),
      );
    });

    it('should not apply special settings in non-AR modes', () => {
      mockGetXRMode.mockReturnValue('vr');
      terrainSystem.createFloorOverlays(mockOptions);
      expect(GroundWithMapTiles.createTerrainMapOverlay).toHaveBeenCalledWith(
        expect.objectContaining({
          rasterScale: 2,
          skipMaxTilesLimit: false,
        }),
      );
    });

    it('should call onPendingTileLoadCheck when overlay is created successfully', async () => {
      const mockOverlay = {
        parent: null,
      } as unknown as Mesh;
      (GroundWithMapTiles.createTerrainMapOverlay as jest.Mock).mockResolvedValue(mockOverlay);

      terrainSystem.createFloorOverlays(mockOptions);

      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(mockOnPendingTileLoadCheck).toHaveBeenCalled();
    });

    it('should call onPendingTileLoadCheck when overlay creation fails', async () => {
      (GroundWithMapTiles.createTerrainMapOverlay as jest.Mock).mockRejectedValue(
        new Error('Failed to create overlay'),
      );

      terrainSystem.createFloorOverlays(mockOptions);

      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(mockOnPendingTileLoadCheck).toHaveBeenCalled();
    });
  });
});
