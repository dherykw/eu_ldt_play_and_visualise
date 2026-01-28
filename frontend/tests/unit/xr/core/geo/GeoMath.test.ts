// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Vector3 } from '@babylonjs/core';
import {
  convertLonLatToWorld,
  convertLonLatToWorldWebMercator,
  computeLonLatBounds,
  computeWorldXZBoundsFromGeoBounds,
} from '../../../../../src/xr/core/geo/GeoMath';
import type { LonLatBounds } from '../../../../../src/xr/core/geo/GeoTypes';

describe('GeoMath', () => {
  describe('convertLonLatToWorld', () => {
    it('should convert same lon/lat to zero offset', () => {
      const result = convertLonLatToWorld(10, 50, 10, 50);
      expect(result.x).toBeCloseTo(0, 5);
      expect(result.y).toBeCloseTo(0, 5);
      expect(result.z).toBeCloseTo(0, 5);
    });

    it('should calculate positive dx for increasing longitude', () => {
      const result = convertLonLatToWorld(11, 50, 10, 50);
      expect(result.x).toBeGreaterThan(0);
      expect(result.z).toBeCloseTo(0, 5);
    });

    it('should calculate positive dz for increasing latitude', () => {
      const result = convertLonLatToWorld(10, 51, 10, 50);
      expect(result.z).toBeGreaterThan(0);
    });

    it('should calculate negative dx for decreasing longitude', () => {
      const result = convertLonLatToWorld(9, 50, 10, 50);
      expect(result.x).toBeLessThan(0);
    });

    it('should calculate negative dz for decreasing latitude', () => {
      const result = convertLonLatToWorld(10, 49, 10, 50);
      expect(result.z).toBeLessThan(0);
    });

    it('should account for latitude in longitude calculation', () => {
      const northResult = convertLonLatToWorld(11, 60, 10, 60);
      const southResult = convertLonLatToWorld(11, 30, 10, 30);
      expect(northResult.x).toBeLessThan(southResult.x);
    });

    it('should return Vector3 object', () => {
      const result = convertLonLatToWorld(10, 50, 10, 50);
      expect(result).toBeInstanceOf(Vector3);
      expect(result.x).toBeDefined();
      expect(result.y).toBeDefined();
      expect(result.z).toBeDefined();
    });

    it('should handle equator coordinates', () => {
      const result = convertLonLatToWorld(10, 5, 0, 0);
      expect(result.x).toBeGreaterThan(0);
      expect(result.z).toBeGreaterThan(0);
    });

    it('should handle negative coordinates', () => {
      const result = convertLonLatToWorld(-10, -50, 0, 0);
      expect(result.x).toBeLessThan(0);
      expect(result.z).toBeLessThan(0);
    });

    it('should always return y = 0', () => {
      const result = convertLonLatToWorld(15, 45, 10, 40);
      expect(result.y).toBeCloseTo(0, 5);
    });
  });

  describe('convertLonLatToWorldWebMercator', () => {
    it('should convert same lon/lat to zero offset', () => {
      const result = convertLonLatToWorldWebMercator(10, 50, 10, 50);
      expect(result.x).toBeCloseTo(0, 5);
      expect(result.z).toBeCloseTo(0, 5);
    });

    it('should calculate positive dx for increasing longitude', () => {
      const result = convertLonLatToWorldWebMercator(11, 50, 10, 50);
      expect(result.x).toBeGreaterThan(0);
    });

    it('should calculate positive dz for increasing latitude', () => {
      const result = convertLonLatToWorldWebMercator(10, 51, 10, 50);
      expect(result.z).toBeGreaterThan(0);
    });

    it('should have different scaling than basic conversion', () => {
      const basicResult = convertLonLatToWorld(12, 51, 10, 50);
      const webMercatorResult = convertLonLatToWorldWebMercator(12, 51, 10, 50);
      expect(Math.abs(basicResult.x - webMercatorResult.x)).toBeGreaterThan(0);
      expect(Math.abs(basicResult.z - webMercatorResult.z)).toBeGreaterThan(0);
    });

    it('should return Vector3 object', () => {
      const result = convertLonLatToWorldWebMercator(10, 50, 10, 50);
      expect(result).toBeInstanceOf(Vector3);
      expect(result.y).toBeCloseTo(0, 5);
    });

    it('should handle equator coordinates', () => {
      const result = convertLonLatToWorldWebMercator(10, 0, 0, 0);
      expect(result.x).toBeGreaterThan(0);
      expect(result.z).toBeCloseTo(0, 5);
    });

    it('should handle negative coordinates', () => {
      const result = convertLonLatToWorldWebMercator(-10, -50, 0, 0);
      expect(result.x).toBeLessThan(0);
      expect(result.z).toBeLessThan(0);
    });

    it('should always return y = 0', () => {
      const result = convertLonLatToWorldWebMercator(15, 45, 10, 40);
      expect(result.y).toBeCloseTo(0, 5);
    });
  });

  describe('computeLonLatBounds', () => {
    it('should return null for empty features', () => {
      const data = { features: [] };
      const result = computeLonLatBounds(data);
      expect(result).toBeNull();
    });

    it('should return null for invalid data', () => {
      const result = computeLonLatBounds(null);
      expect(result).toBeNull();
    });

    it('should return null for data without features', () => {
      const data = { type: 'FeatureCollection' };
      const result = computeLonLatBounds(data);
      expect(result).toBeNull();
    });

    it('should compute bounds from Point features', () => {
      const data = {
        features: [
          { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
          { geometry: { type: 'Point', coordinates: [20, 60] }, properties: {} },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(20);
      expect(result!.minLat).toBeLessThanOrEqual(50);
      expect(result!.maxLat).toBeGreaterThanOrEqual(60);
    });

    it('should compute bounds from Polygon features', () => {
      const data = {
        features: [
          {
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [10, 50],
                  [20, 50],
                  [20, 60],
                  [10, 60],
                  [10, 50],
                ],
              ],
            },
            properties: {},
          },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(20);
    });

    it('should compute bounds from MultiPolygon features', () => {
      const data = {
        features: [
          {
            geometry: {
              type: 'MultiPolygon',
              coordinates: [
                [
                  [
                    [10, 50],
                    [15, 50],
                    [15, 55],
                    [10, 55],
                    [10, 50],
                  ],
                ],
                [
                  [
                    [20, 60],
                    [25, 60],
                    [25, 65],
                    [20, 65],
                    [20, 60],
                  ],
                ],
              ],
            },
            properties: {},
          },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(25);
    });

    it('should compute bounds from MultiPoint features', () => {
      const data = {
        features: [
          {
            geometry: {
              type: 'MultiPoint',
              coordinates: [
                [10, 50],
                [20, 60],
                [15, 55],
              ],
            },
            properties: {},
          },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(20);
    });

    it('should apply default padding factor of 0.1', () => {
      const data = {
        features: [
          { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
          { geometry: { type: 'Point', coordinates: [20, 60] }, properties: {} },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      const lonDiff = 20 - 10;
      const expectedPadding = 0.1;
      expect(result!.minLon).toBeCloseTo(10 - lonDiff * expectedPadding, 5);
      expect(result!.maxLon).toBeCloseTo(20 + lonDiff * expectedPadding, 5);
    });

    it('should apply custom padding factor', () => {
      const data = {
        features: [
          { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
          { geometry: { type: 'Point', coordinates: [20, 60] }, properties: {} },
        ],
      };
      const result = computeLonLatBounds(data, 0.2);
      expect(result).not.toBeNull();
      const lonDiff = 20 - 10;
      const expectedPadding = 0.2;
      expect(result!.minLon).toBeCloseTo(10 - lonDiff * expectedPadding, 5);
      expect(result!.maxLon).toBeCloseTo(20 + lonDiff * expectedPadding, 5);
    });

    it('should handle negative padding factor as zero', () => {
      const data = {
        features: [
          { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
          { geometry: { type: 'Point', coordinates: [20, 60] }, properties: {} },
        ],
      };
      const result = computeLonLatBounds(data, -0.1);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeCloseTo(10, 5);
      expect(result!.maxLon).toBeCloseTo(20, 5);
    });

    it('should ignore features without geometry', () => {
      const data = {
        features: [
          { properties: {} },
          { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
          { geometry: { type: 'Point', coordinates: [20, 60] }, properties: {} },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(20);
    });

    it('should handle nested features in data.features', () => {
      const data = {
        data: {
          features: [
            { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
            { geometry: { type: 'Point', coordinates: [20, 60] }, properties: {} },
          ],
        },
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(20);
    });

    it('should ignore invalid coordinates', () => {
      const data = {
        features: [
          { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
          { geometry: { type: 'Point', coordinates: [NaN, Infinity] }, properties: {} },
          { geometry: { type: 'Point', coordinates: [20, 60] }, properties: {} },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(20);
    });

    it('should handle single point', () => {
      const data = {
        features: [{ geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} }],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
      expect(result!.minLon).toBeLessThanOrEqual(10);
      expect(result!.maxLon).toBeGreaterThanOrEqual(10);
    });

    it('should handle features with null geometry', () => {
      const data = {
        features: [
          { geometry: null, properties: {} },
          { geometry: { type: 'Point', coordinates: [10, 50] }, properties: {} },
        ],
      };
      const result = computeLonLatBounds(data);
      expect(result).not.toBeNull();
    });
  });

  describe('computeWorldXZBoundsFromGeoBounds', () => {
    const geoBounds: LonLatBounds = {
      minLon: 10,
      maxLon: 20,
      minLat: 50,
      maxLat: 60,
    };

    it('should compute world bounds in basic mode', () => {
      const result = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null, 'basic');
      expect(result.minX).toBeLessThan(result.maxX);
      expect(result.minZ).toBeLessThan(result.maxZ);
    });

    it('should apply padding in basic mode', () => {
      const result = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null, 'basic');
      const boundsWithoutPadding = computeWorldXZBoundsFromGeoBounds(
        { minLon: 15, maxLon: 15, minLat: 55, maxLat: 55 },
        15,
        55,
        null,
        'basic',
      );
      expect(result.minX).toBeLessThan(boundsWithoutPadding.minX);
      expect(result.maxX).toBeGreaterThan(boundsWithoutPadding.maxX);
    });

    it('should apply no padding in tiles mode', () => {
      const smallBounds: LonLatBounds = { minLon: 15, maxLon: 16, minLat: 55, maxLat: 56 };
      const result = computeWorldXZBoundsFromGeoBounds(smallBounds, 15, 55, null, 'tiles');
      const widthX = result.maxX - result.minX;
      const widthZ = result.maxZ - result.minZ;
      expect(widthX).toBeGreaterThan(0);
      expect(widthZ).toBeGreaterThan(0);
    });

    it('should apply world offset if provided', () => {
      const offset = new Vector3(100, 0, 50);
      const resultWithOffset = computeWorldXZBoundsFromGeoBounds(
        geoBounds,
        15,
        55,
        offset,
        'basic',
      );
      const resultWithoutOffset = computeWorldXZBoundsFromGeoBounds(
        geoBounds,
        15,
        55,
        null,
        'basic',
      );
      expect(resultWithOffset.minX).toBeGreaterThan(resultWithoutOffset.minX);
      expect(resultWithOffset.minZ).toBeGreaterThan(resultWithoutOffset.minZ);
    });

    it('should return BBox with correct structure', () => {
      const result = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null, 'basic');
      expect(result).toHaveProperty('minX');
      expect(result).toHaveProperty('maxX');
      expect(result).toHaveProperty('minZ');
      expect(result).toHaveProperty('maxZ');
    });

    it('should use WebMercator in tiles mode', () => {
      const basicResult = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null, 'basic');
      const tilesResult = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null, 'tiles');
      expect(Math.abs(basicResult.minX - tilesResult.minX)).toBeGreaterThan(0);
    });

    it('should use basic projection by default', () => {
      const resultDefault = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null);
      const resultBasic = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null, 'basic');
      expect(resultDefault.minX).toBeCloseTo(resultBasic.minX, 5);
      expect(resultDefault.maxX).toBeCloseTo(resultBasic.maxX, 5);
    });

    it('should handle bbox mode', () => {
      const result = computeWorldXZBoundsFromGeoBounds(geoBounds, 15, 55, null, 'bbox');
      expect(result.minX).toBeLessThan(result.maxX);
      expect(result.minZ).toBeLessThan(result.maxZ);
    });

    it('should handle different center coordinates', () => {
      const result1 = computeWorldXZBoundsFromGeoBounds(geoBounds, 10, 50, null, 'basic');
      const result2 = computeWorldXZBoundsFromGeoBounds(geoBounds, 20, 60, null, 'basic');
      expect(result1.minX).not.toBeCloseTo(result2.minX, 1);
    });

    it('should handle negative coordinates', () => {
      const negativeGeoBounds: LonLatBounds = {
        minLon: -20,
        maxLon: -10,
        minLat: -60,
        maxLat: -50,
      };
      const result = computeWorldXZBoundsFromGeoBounds(negativeGeoBounds, -15, -55, null, 'basic');
      expect(result.minX).toBeLessThan(result.maxX);
      expect(result.minZ).toBeLessThan(result.maxZ);
    });

    it('should handle equator coordinates', () => {
      const equatorGeoBounds: LonLatBounds = {
        minLon: -10,
        maxLon: 10,
        minLat: -5,
        maxLat: 5,
      };
      const result = computeWorldXZBoundsFromGeoBounds(equatorGeoBounds, 0, 0, null, 'basic');
      expect(result.minX).toBeLessThan(result.maxX);
      expect(result.minZ).toBeLessThan(result.maxZ);
    });
  });
});
