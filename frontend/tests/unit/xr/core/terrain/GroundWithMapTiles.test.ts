// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { DynamicTexture, MeshBuilder, StandardMaterial } from '@babylonjs/core';
import type { Scene } from '@babylonjs/core';
import {
  getTileRangeForBounds,
  chooseZoomForBounds,
  splitBoundsMercator,
  buildMapTilesTextureCanvas,
  createTerrainMapOverlay,
} from '../../../../../src/xr/core/terrain/GroundWithMapTiles';

const mockMapInstance = {
  loaded: jest.fn().mockReturnValue(false),
  once: jest.fn(),
  on: jest.fn(),
  off: jest.fn(),
  getCanvas: jest.fn(() => document.createElement('canvas')),
  fitBounds: jest.fn(),
  resize: jest.fn(),
  remove: jest.fn(),
};

jest.mock('maplibre-gl', () => ({
  __esModule: true,
  default: {
    Map: jest.fn().mockImplementation(() => mockMapInstance),
  },
}));

global.fetch = jest.fn();
global.createImageBitmap = jest.fn();

describe('GroundWithMapTiles', () => {
  let mockScene: Scene;

  beforeEach(() => {
    jest.clearAllMocks();

    mockScene = {
      metadata: {},
      resetCachedMaterial: jest.fn(),
      markAllMaterialsAsDirty: jest.fn(),
      getEngine: jest.fn(() => ({
        wipeCaches: jest.fn(),
      })),
    } as unknown as Scene;

    (global.fetch as jest.Mock).mockReset();
    (global.createImageBitmap as jest.Mock).mockReset();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getTileRangeForBounds', () => {
    it('should calculate tile range for given bounds at zoom 0', () => {
      const bounds = {
        minLon: -10,
        maxLon: 10,
        minLat: -10,
        maxLat: 10,
      };

      const range = getTileRangeForBounds(bounds, 0);

      expect(range).toBeDefined();
      expect(range.xMin).toBeDefined();
      expect(range.xMax).toBeDefined();
      expect(range.yMin).toBeDefined();
      expect(range.yMax).toBeDefined();
    });

    it('should calculate tile range for higher zoom levels', () => {
      const bounds = {
        minLon: -10,
        maxLon: 10,
        minLat: -10,
        maxLat: 10,
      };

      const range = getTileRangeForBounds(bounds, 5);

      expect(range).toBeDefined();
      expect(range.xMax).toBeGreaterThanOrEqual(range.xMin);
      expect(range.yMax).toBeGreaterThanOrEqual(range.yMin);
    });

    it('should handle world bounds', () => {
      const bounds = {
        minLon: -180,
        maxLon: 180,
        minLat: -85,
        maxLat: 85,
      };

      const range = getTileRangeForBounds(bounds, 1);

      expect(range).toBeDefined();
      expect(range.xMin).toBeGreaterThanOrEqual(0);
    });

    it('should handle small bounds', () => {
      const bounds = {
        minLon: 0,
        maxLon: 1,
        minLat: 0,
        maxLat: 1,
      };

      const range = getTileRangeForBounds(bounds, 10);

      expect(range).toBeDefined();
      expect(range.xMax).toBeGreaterThanOrEqual(range.xMin);
    });
  });

  describe('chooseZoomForBounds', () => {
    it('should return reasonable zoom for large bounds', () => {
      const bounds = {
        minLon: -180,
        maxLon: 180,
        minLat: -85,
        maxLat: 85,
      };

      const zoom = chooseZoomForBounds(bounds, 4096, 256);

      expect(zoom).toBeGreaterThanOrEqual(0);
      expect(zoom).toBeLessThanOrEqual(20);
    });

    it('should return higher zoom for smaller bounds', () => {
      const largeBounds = {
        minLon: -100,
        maxLon: 100,
        minLat: -50,
        maxLat: 50,
      };

      const smallBounds = {
        minLon: -1,
        maxLon: 1,
        minLat: -1,
        maxLat: 1,
      };

      const zoomLarge = chooseZoomForBounds(largeBounds, 4096, 256);
      const zoomSmall = chooseZoomForBounds(smallBounds, 4096, 256);

      expect(zoomSmall).toBeGreaterThan(zoomLarge);
    });

    it('should clamp zoom between 0 and 20', () => {
      const verySmallBounds = {
        minLon: 0,
        maxLon: 0.0001,
        minLat: 0,
        maxLat: 0.0001,
      };

      const zoom = chooseZoomForBounds(verySmallBounds, 4096, 256);

      expect(zoom).toBeGreaterThanOrEqual(0);
      expect(zoom).toBeLessThanOrEqual(20);
    });

    it('should consider maxTextureSizePx parameter', () => {
      const bounds = {
        minLon: -10,
        maxLon: 10,
        minLat: -10,
        maxLat: 10,
      };

      const zoom1 = chooseZoomForBounds(bounds, 2048, 256);
      const zoom2 = chooseZoomForBounds(bounds, 4096, 256);

      expect(zoom2).toBeGreaterThanOrEqual(zoom1);
    });

    it('should handle edge case with very small dimension', () => {
      const bounds = {
        minLon: 0,
        maxLon: 0,
        minLat: 0,
        maxLat: 1,
      };

      const zoom = chooseZoomForBounds(bounds, 4096, 256);

      expect(zoom).toBeGreaterThanOrEqual(0);
      expect(zoom).toBeLessThanOrEqual(20);
    });
  });

  describe('splitBoundsMercator', () => {
    it('should split bounds into single tile', () => {
      const bounds = {
        minLon: -10,
        maxLon: 10,
        minLat: -10,
        maxLat: 10,
      };

      const tiles = splitBoundsMercator(bounds, 1, 1);

      expect(tiles).toHaveLength(1);
      expect(tiles[0]).toMatchObject({
        minLon: expect.any(Number),
        maxLon: expect.any(Number),
        minLat: expect.any(Number),
        maxLat: expect.any(Number),
      });
    });

    it('should split bounds into multiple tiles', () => {
      const bounds = {
        minLon: -10,
        maxLon: 10,
        minLat: -10,
        maxLat: 10,
      };

      const tiles = splitBoundsMercator(bounds, 2, 2);

      expect(tiles).toHaveLength(4);
      tiles.forEach((tile) => {
        expect(tile.minLon).toBeLessThan(tile.maxLon);
        expect(tile.minLat).toBeLessThan(tile.maxLat);
      });
    });

    it('should split bounds into correct number of tiles', () => {
      const bounds = {
        minLon: 0,
        maxLon: 100,
        minLat: 0,
        maxLat: 50,
      };

      const tiles = splitBoundsMercator(bounds, 3, 2);

      expect(tiles).toHaveLength(6);
    });

    it('should maintain bounds coverage', () => {
      const bounds = {
        minLon: -10,
        maxLon: 10,
        minLat: -10,
        maxLat: 10,
      };

      const tiles = splitBoundsMercator(bounds, 2, 2);

      expect(tiles[0].minLon).toBeCloseTo(bounds.minLon, 1);
      expect(tiles[0].maxLat).toBeCloseTo(bounds.maxLat, 1);

      const lastTile = tiles[tiles.length - 1];
      expect(lastTile.maxLon).toBeCloseTo(bounds.maxLon, 1);
      expect(lastTile.minLat).toBeCloseTo(bounds.minLat, 1);
    });

    it('should handle single row', () => {
      const bounds = {
        minLon: 0,
        maxLon: 100,
        minLat: 0,
        maxLat: 50,
      };

      const tiles = splitBoundsMercator(bounds, 5, 1);

      expect(tiles).toHaveLength(5);
    });

    it('should handle single column', () => {
      const bounds = {
        minLon: 0,
        maxLon: 100,
        minLat: 0,
        maxLat: 50,
      };

      const tiles = splitBoundsMercator(bounds, 1, 5);

      expect(tiles).toHaveLength(5);
    });
  });

  describe('buildMapTilesTextureCanvas', () => {
    beforeEach(() => {
      document.createElement = jest.fn((tagName: string) => {
        if (tagName === 'div') {
          const div = {
            style: {} as CSSStyleDeclaration,
          } as HTMLDivElement;
          return div;
        }
        if (tagName === 'canvas') {
          const canvas = {
            width: 0,
            height: 0,
            getContext: jest.fn(() => ({
              clearRect: jest.fn(),
              drawImage: jest.fn(),
            })),
          } as unknown as HTMLCanvasElement;
          return canvas;
        }
        return {} as HTMLElement;
      });

      document.body.appendChild = jest.fn();
      document.body.removeChild = jest.fn();

      mockMapInstance.loaded.mockReturnValue(true);
      mockMapInstance.once.mockImplementation((event, callback) => {
        if (event === 'load') {
          setTimeout(callback, 0);
        }
      });
      mockMapInstance.on.mockImplementation((event, callback) => {
        if (event === 'idle') {
          setTimeout(callback, 0);
        }
      });
    });

    it('should create canvas with correct dimensions', async () => {
      const result = await buildMapTilesTextureCanvas({
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        tilesX: 2,
        tilesY: 2,
        tileSizePx: 512,
      });

      expect(result).toBeDefined();
      expect(result.width).toBe(1024);
      expect(result.height).toBe(1024);
    });

    it('should handle single tile', async () => {
      const result = await buildMapTilesTextureCanvas({
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        tilesX: 1,
        tilesY: 1,
        tileSizePx: 256,
      });

      expect(result).toBeDefined();
      expect(result.width).toBe(256);
      expect(result.height).toBe(256);
    });

    it('should cleanup map and container', async () => {
      await buildMapTilesTextureCanvas({
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        tilesX: 1,
        tilesY: 1,
        tileSizePx: 256,
      });

      expect(mockMapInstance.remove).toHaveBeenCalled();
      expect(document.body.removeChild).toHaveBeenCalled();
    });

    it('should use provided timeout', async () => {
      const customTimeout = 3000;

      await buildMapTilesTextureCanvas({
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        tilesX: 1,
        tilesY: 1,
        tileSizePx: 256,
        timeoutMs: customTimeout,
      });

      expect(mockMapInstance.fitBounds).toHaveBeenCalled();
    });
  });

  describe('createTerrainMapOverlay', () => {
    beforeEach(() => {
      (global.fetch as jest.Mock).mockImplementation(() =>
        Promise.resolve({
          ok: true,
          blob: () => Promise.resolve(new Blob()),
        }),
      );

      (global.createImageBitmap as jest.Mock).mockImplementation(() =>
        Promise.resolve({
          close: jest.fn(),
          width: 256,
          height: 256,
        } as unknown as ImageBitmap),
      );

      document.createElement = jest.fn((tagName: string) => {
        if (tagName === 'canvas') {
          const canvas = {
            width: 0,
            height: 0,
            getContext: jest.fn(() => ({
              clearRect: jest.fn(),
              drawImage: jest.fn(),
              imageSmoothingEnabled: true,
              imageSmoothingQuality: 'high',
            })),
          } as unknown as HTMLCanvasElement;
          return canvas;
        }
        return {} as HTMLElement;
      });

      (DynamicTexture as unknown as jest.Mock).mockImplementation(function (
        this: unknown,
        name: string,
      ) {
        const self = this as {
          name: string;
          getContext: jest.Mock;
          update: jest.Mock;
          updateSamplingMode: jest.Mock;
          vScale: number;
          vOffset: number;
        };
        self.name = name;
        self.getContext = jest.fn(() => ({
          clearRect: jest.fn(),
          drawImage: jest.fn(),
        }));
        self.update = jest.fn();
        self.updateSamplingMode = jest.fn();
        self.vScale = 1;
        self.vOffset = 0;
      });
    });

    it('should create mesh overlay with raster tiles', async () => {
      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(result).toBeDefined();
      expect(MeshBuilder.CreateGround).toHaveBeenCalled();
    });

    it('should return null if both tile methods fail', async () => {
      (global.fetch as jest.Mock).mockImplementation(() =>
        Promise.reject(new Error('Fetch failed')),
      );

      mockMapInstance.once.mockImplementation((event, callback) => {
        if (event === 'error') {
          setTimeout(() => callback(new Error('Map error')), 0);
        }
      });

      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(result).toBeNull();
    });

    it('should set mesh position from worldCenterXZ', async () => {
      const worldCenter = { x: 100, z: 200 };

      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: worldCenter,
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(result).toBeDefined();
      expect(result!.position.x).toBe(worldCenter.x);
      expect(result!.position.z).toBe(worldCenter.z);
    });

    it('should use custom y position when provided', async () => {
      const customY = 5.5;

      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
        y: customY,
      });

      expect(result).toBeDefined();
      expect(result!.position.y).toBe(customY);
    });

    it('should use default y position when not provided', async () => {
      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(result).toBeDefined();
      expect(result!.position.y).toBe(-0.09);
    });

    it('should create material with correct properties', async () => {
      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(result).toBeDefined();
      expect(result!.material).toBeInstanceOf(StandardMaterial);

      const material = result!.material as unknown as {
        disableLighting: boolean;
        backFaceCulling: boolean;
      };
      expect(material.disableLighting).toBe(true);
      expect(material.backFaceCulling).toBe(false);
    });

    it('should set mesh to not pickable', async () => {
      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(result).toBeDefined();
      expect(result!.isPickable).toBe(false);
    });

    it('should enable shadow receiving', async () => {
      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(result).toBeDefined();
      expect(result!.receiveShadows).toBe(true);
    });

    it('should respect custom alpha parameter', async () => {
      const customAlpha = 0.5;

      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
        alpha: customAlpha,
      });

      expect(result).toBeDefined();
      const material = result!.material as unknown as { alpha: number };
      expect(material.alpha).toBe(customAlpha);
    });

    it('should use skipMaxTilesLimit when provided', async () => {
      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 100,
          minLat: 0,
          maxLat: 100,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 10000, height: 10000 },
        skipMaxTilesLimit: true,
      });

      expect(result).toBeDefined();
    });

    it('should use custom rasterScale when provided', async () => {
      const result = await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
        rasterScale: 2,
      });

      expect(result).toBeDefined();
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('@2x.png'),
        expect.any(Object),
      );
    });

    it('should reset scene caches after creation', async () => {
      await createTerrainMapOverlay({
        scene: mockScene,
        style: 'test-style',
        bounds: {
          minLon: 0,
          maxLon: 10,
          minLat: 0,
          maxLat: 10,
        },
        worldCenterXZ: { x: 0, z: 0 },
        worldSizeMeters: { width: 1000, height: 1000 },
      });

      expect(mockScene.resetCachedMaterial).toHaveBeenCalled();
      expect(mockScene.markAllMaterialsAsDirty).toHaveBeenCalled();
    });
  });
});
