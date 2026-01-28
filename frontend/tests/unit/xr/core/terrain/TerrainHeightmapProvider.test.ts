// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { getTerrainHeightmap } from '../../../../../src/xr/core/terrain/TerrainHeightmapProvider';

if (typeof ImageData === 'undefined') {
  global.ImageData = class ImageData {
    data: Uint8ClampedArray;
    width: number;
    height: number;

    constructor(dataOrWidth: Uint8ClampedArray | number, widthOrHeight: number, height?: number) {
      if (dataOrWidth instanceof Uint8ClampedArray) {
        this.data = dataOrWidth;
        this.width = widthOrHeight;
        this.height = height!;
      } else {
        this.width = dataOrWidth;
        this.height = widthOrHeight;
        this.data = new Uint8ClampedArray(dataOrWidth * widthOrHeight * 4);
      }
    }
  } as typeof ImageData;
}

class MockImage {
  private _src: string = '';
  crossOrigin: string = '';
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  width: number = 256;
  height: number = 256;

  get src(): string {
    return this._src;
  }

  set src(value: string) {
    this._src = value;
    Promise.resolve().then(() => {
      if (this.onload) {
        this.onload();
      }
    });
  }
}

class MockCanvasRenderingContext2D {
  canvas: HTMLCanvasElement;
  imageData: ImageData | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  drawImage(
    _image: HTMLImageElement,
    _sx: number,
    _sy: number,
    _sw?: number,
    _sh?: number,
    _dx?: number,
    _dy?: number,
    _dw?: number,
    _dh?: number,
  ): void {}

  getImageData(_sx: number, _sy: number, sw: number, sh: number): ImageData {
    if (this.imageData) {
      return this.imageData;
    }

    const data = new Uint8ClampedArray(sw * sh * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 128;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 255;
    }

    return new ImageData(data, sw, sh);
  }
}

describe('TerrainHeightmapProvider', () => {
  let originalImage: typeof Image;
  let originalCreateElement: typeof document.createElement;

  beforeEach(() => {
    originalImage = global.Image;
    originalCreateElement = document.createElement;

    global.Image = MockImage as unknown as typeof Image;

    document.createElement = jest.fn((tagName: string) => {
      if (tagName === 'canvas') {
        const canvas = originalCreateElement.call(document, 'canvas') as HTMLCanvasElement;

        const originalGetContext = canvas.getContext.bind(canvas);
        canvas.getContext = jest.fn((contextId: string) => {
          if (contextId === '2d') {
            return new MockCanvasRenderingContext2D(canvas) as unknown as CanvasRenderingContext2D;
          }
          return originalGetContext(contextId);
        }) as typeof canvas.getContext;

        return canvas;
      }
      return originalCreateElement.call(document, tagName);
    }) as unknown as typeof document.createElement;
  });

  afterEach(() => {
    global.Image = originalImage;
    document.createElement = originalCreateElement;
    jest.clearAllMocks();
  });

  describe('getTerrainHeightmap', () => {
    it('should extract bounding box from Point geometry', async () => {
      const geojson: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [10.0, 50.0],
            },
            properties: {},
          },
        ],
      };

      const result = await getTerrainHeightmap(geojson, 14);

      expect(result).toBeDefined();
      expect(result.bounds).toBeDefined();
      expect(result.bounds.minLon).toBeLessThanOrEqual(10.0);
      expect(result.bounds.maxLon).toBeGreaterThanOrEqual(10.0);
    }, 10000);

    it('should return HeightmapResult with correct structure', async () => {
      const geojson: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [10.0, 50.0],
            },
            properties: {},
          },
        ],
      };

      const result = await getTerrainHeightmap(geojson, 14);

      expect(result).toHaveProperty('canvas');
      expect(result).toHaveProperty('heightData');
      expect(result).toHaveProperty('width');
      expect(result).toHaveProperty('height');
      expect(result).toHaveProperty('metersPerPixel');
      expect(result).toHaveProperty('bounds');
      expect(result.canvas).toBeInstanceOf(HTMLCanvasElement);
      expect(result.heightData).toBeInstanceOf(Float32Array);
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
    }, 10000);

    it('should throw error for empty features', async () => {
      const geojson: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: [],
      };

      await expect(getTerrainHeightmap(geojson, 14)).rejects.toThrow(
        'Could not extract valid bbox from GeoJSON',
      );
    });
  });
});
