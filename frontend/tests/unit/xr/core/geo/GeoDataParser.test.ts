// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Vector3 } from '@babylonjs/core';
import GeoDataParser from '../../../../../src/xr/core/geo/GeoDataParser';
import type {
  GeoJSONFeature,
  GeoJSONFile,
  FeatureGeometry,
} from '../../../../../src/xr/core/geo/GeoTypes';

describe('GeoDataParser', () => {
  const mockToWorld = jest.fn();
  const mockGetWorldOffset = jest.fn();

  let parser: GeoDataParser;

  beforeEach(() => {
    mockToWorld.mockClear();
    mockGetWorldOffset.mockClear();
    mockToWorld.mockReturnValue(new Vector3(0, 0, 0));
    mockGetWorldOffset.mockReturnValue(null);
    parser = new GeoDataParser({
      toWorld: mockToWorld,
      getWorldOffset: mockGetWorldOffset,
    });
  });

  describe('parseGeoJSON', () => {
    it('should return empty list when data is empty', () => {
      const data: GeoJSONFile = {};
      const result = parser.parseGeoJSON(data);
      expect(result).toEqual({ list: [], lon0: null, lat0: null });
    });

    it('should return empty list when features array is empty', () => {
      const data: GeoJSONFile = { features: [] };
      const result = parser.parseGeoJSON(data);
      expect(result).toEqual({ list: [], lon0: null, lat0: null });
    });

    it('should return empty list when features array has no valid geometry', () => {
      const data: GeoJSONFile = {
        features: [
          { geometry: undefined },
          { geometry: { type: 'Point' } }, // missing coordinates
        ],
      };
      const result = parser.parseGeoJSON(data);
      expect(result).toEqual({ list: [], lon0: null, lat0: null });
    });

    it('should extract features from root level', () => {
      const data: GeoJSONFile = {
        features: [
          {
            geometry: {
              type: 'Point',
              coordinates: [10, 20],
            },
          },
        ],
      };
      const result = parser.parseGeoJSON(data);
      expect(result.list).toHaveLength(1);
      expect(result.lon0).toBe(10);
      expect(result.lat0).toBe(20);
    });

    it('should extract features from data.features nested structure', () => {
      const data: GeoJSONFile = {
        data: {
          features: [
            {
              geometry: {
                type: 'Point',
                coordinates: [15, 25],
              },
            },
          ],
        },
      };
      const result = parser.parseGeoJSON(data);
      expect(result.list).toHaveLength(1);
      expect(result.lon0).toBe(15);
      expect(result.lat0).toBe(25);
    });

    it('should prefer root features over nested data.features', () => {
      const data: GeoJSONFile = {
        features: [
          {
            geometry: {
              type: 'Point',
              coordinates: [10, 20],
            },
          },
        ],
        data: {
          features: [
            {
              geometry: {
                type: 'Point',
                coordinates: [30, 40],
              },
            },
          ],
        },
      };
      const result = parser.parseGeoJSON(data);
      expect(result.lon0).toBe(10);
      expect(result.lat0).toBe(20);
    });

    describe('with Polygon geometry', () => {
      it('should extract coordinates from first ring of polygon', () => {
        const data: GeoJSONFile = {
          features: [
            {
              geometry: {
                type: 'Polygon',
                coordinates: [
                  [
                    [5, 10],
                    [15, 10],
                    [15, 20],
                    [5, 20],
                    [5, 10],
                  ],
                ],
              },
            },
          ],
        };
        const result = parser.parseGeoJSON(data);
        expect(result.lon0).toBe(5);
        expect(result.lat0).toBe(10);
      });

      it('should return null coordinates when polygon ring is empty', () => {
        const data: GeoJSONFile = {
          features: [
            {
              geometry: {
                type: 'Polygon',
                coordinates: [[]],
              },
            },
          ],
        };
        const result = parser.parseGeoJSON(data);
        expect(result).toEqual({ list: [], lon0: null, lat0: null });
      });

      it('should return null coordinates when first point has less than 2 elements', () => {
        const data = {
          features: [
            {
              geometry: {
                type: 'Polygon',
                coordinates: [[[5]]],
              },
            },
          ],
        } as unknown as GeoJSONFile;
        const result = parser.parseGeoJSON(data);
        expect(result).toEqual({ list: [], lon0: null, lat0: null });
      });
    });

    describe('with MultiPolygon geometry', () => {
      it('should extract coordinates from first ring of first polygon', () => {
        const data: GeoJSONFile = {
          features: [
            {
              geometry: {
                type: 'MultiPolygon',
                coordinates: [
                  [
                    [
                      [1, 2],
                      [3, 4],
                    ],
                  ],
                  [
                    [
                      [5, 6],
                      [7, 8],
                    ],
                  ],
                ],
              },
            },
          ],
        };
        const result = parser.parseGeoJSON(data);
        expect(result.lon0).toBe(1);
        expect(result.lat0).toBe(2);
      });
    });

    describe('with Point geometry', () => {
      it('should extract coordinates from point', () => {
        const data: GeoJSONFile = {
          features: [
            {
              geometry: {
                type: 'Point',
                coordinates: [12, 34],
              },
            },
          ],
        };
        const result = parser.parseGeoJSON(data);
        expect(result.lon0).toBe(12);
        expect(result.lat0).toBe(34);
      });

      it('should return null when point has less than 2 coordinates', () => {
        const data = {
          features: [
            {
              geometry: {
                type: 'Point',
                coordinates: [12],
              },
            },
          ],
        } as unknown as GeoJSONFile;
        const result = parser.parseGeoJSON(data);
        expect(result).toEqual({ list: [], lon0: null, lat0: null });
      });
    });

    describe('with MultiPoint geometry', () => {
      it('should extract coordinates from first point', () => {
        const data: GeoJSONFile = {
          features: [
            {
              geometry: {
                type: 'MultiPoint',
                coordinates: [
                  [10, 20],
                  [30, 40],
                ],
              },
            },
          ],
        };
        const result = parser.parseGeoJSON(data);
        expect(result.lon0).toBe(10);
        expect(result.lat0).toBe(20);
      });

      it('should return null when multipoint is empty', () => {
        const data = {
          features: [
            {
              geometry: {
                type: 'MultiPoint',
                coordinates: [],
              },
            },
          ],
        } as unknown as GeoJSONFile;
        const result = parser.parseGeoJSON(data);
        expect(result).toEqual({ list: [], lon0: null, lat0: null });
      });

      it('should return null when first point has less than 2 coordinates', () => {
        const data = {
          features: [
            {
              geometry: {
                type: 'MultiPoint',
                coordinates: [[10]],
              },
            },
          ],
        } as unknown as GeoJSONFile;
        const result = parser.parseGeoJSON(data);
        expect(result).toEqual({ list: [], lon0: null, lat0: null });
      });
    });

    it('should return null coordinates when no geometry type is supported', () => {
      const data: GeoJSONFile = {
        features: [
          {
            geometry: {
              type: 'LineString',
              coordinates: [
                [1, 2],
                [3, 4],
              ],
            } as unknown as FeatureGeometry,
          },
        ],
      };
      const result = parser.parseGeoJSON(data);
      expect(result).toEqual({ list: [], lon0: null, lat0: null });
    });

    it('should find first valid geometry when earlier features have invalid geometry', () => {
      const data: GeoJSONFile = {
        features: [
          {
            geometry: {
              type: 'Point',
              coordinates: undefined,
            },
          },
          {
            geometry: {
              type: 'Point',
              coordinates: [50, 60],
            },
          },
        ],
      };
      const result = parser.parseGeoJSON(data);
      expect(result.lon0).toBe(50);
      expect(result.lat0).toBe(60);
    });
  });

  describe('findSceneFocusPoint', () => {
    const createPointFeature = (coords: [number, number]): GeoJSONFeature => ({
      geometry: {
        type: 'Point',
        coordinates: coords,
      },
    });

    const createPolygonFeature = (ring: [number, number][]): GeoJSONFeature => ({
      geometry: {
        type: 'Polygon',
        coordinates: [ring],
      },
    });

    it('should return null when feature list is empty', () => {
      const result = parser.findSceneFocusPoint([], 0, 0);
      expect(result).toBeNull();
    });

    it('should return null when no valid features can be processed', () => {
      const features: GeoJSONFeature[] = [
        {
          geometry: {
            type: 'Point',
            coordinates: undefined,
          },
        },
      ];
      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).toBeNull();
    });

    it('should calculate average position for multiple points', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const features = [createPointFeature([10, 20]), createPointFeature([20, 40])];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(15);
      expect(result!.z).toBe(30);
      expect(result!.y).toBe(0);
    });

    it('should skip features with text values', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const features: GeoJSONFeature[] = [
        {
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: { vr_text: 'Some text' }, // This should be skipped
        },
        createPointFeature([20, 40]),
      ];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(20);
      expect(result!.z).toBe(40);
    });

    it('should process polygon features', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const features = [
        createPolygonFeature([
          [0, 0],
          [10, 0],
          [10, 10],
          [0, 10],
          [0, 0],
        ]),
      ];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(4);
      expect(result!.z).toBe(4);
    });

    it('should handle polygon with empty ring', () => {
      const features: GeoJSONFeature[] = [
        {
          geometry: {
            type: 'Polygon',
            coordinates: [[]],
          },
        },
      ];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).toBeNull();
    });

    it('should handle multipolygon features', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const features: GeoJSONFeature[] = [
        {
          geometry: {
            type: 'MultiPolygon',
            coordinates: [
              [
                [
                  [0, 0],
                  [10, 0],
                  [10, 10],
                  [0, 10],
                  [0, 0],
                ],
              ],
            ],
          },
        },
      ];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
    });

    it('should handle multipoint features', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const features: GeoJSONFeature[] = [
        {
          geometry: {
            type: 'MultiPoint',
            coordinates: [
              [10, 20],
              [30, 40],
            ],
          },
        },
      ];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(20);
      expect(result!.z).toBe(30);
    });

    it('should skip invalid coordinates in polygon rings', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const features = [
        {
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [10, 20],
                [5, 0],
                [30, 40],
              ],
            ],
          },
        },
      ] as unknown as GeoJSONFeature[];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(15);
      expect(result!.z).toBe(20);
    });

    it('should apply world offset to calculated focus point', () => {
      const offset = new Vector3(100, 0, 200);
      const mockVector = new Vector3(10, 0, 20);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (mockVector as any).add = jest.fn(
        (other: Vector3) =>
          new Vector3(mockVector.x + other.x, mockVector.y + other.y, mockVector.z + other.z),
      );
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      mockToWorld.mockImplementation((_lon: number, _lat: number) => mockVector);
      mockGetWorldOffset.mockReturnValue(offset);

      const features = [createPointFeature([10, 20])];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(110);
      expect(result!.z).toBe(220);
    });

    it('should skip features with invalid geometry type', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const features: GeoJSONFeature[] = [
        {
          geometry: {
            type: 'LineString',
            coordinates: [
              [0, 0],
              [10, 10],
            ],
          } as unknown as FeatureGeometry,
        },
        createPointFeature([20, 30]),
      ];

      const result = parser.findSceneFocusPoint(features, 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(20);
      expect(result!.z).toBe(30);
    });
  });

  describe('getWorldPoint', () => {
    it('should return null for invalid coordinates', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = parser.getWorldPoint(undefined as any, 0, 0);
      expect(result).toBeNull();
    });

    it('should return null for array with less than 2 elements', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = parser.getWorldPoint([10] as any, 0, 0);
      expect(result).toBeNull();
    });

    it('should return world point without offset', () => {
      const worldPoint = new Vector3(100, 0, 200);
      mockToWorld.mockReturnValue(worldPoint);
      mockGetWorldOffset.mockReturnValue(null);

      const result = parser.getWorldPoint([10, 20], 0, 0);
      expect(result).toBe(worldPoint);
      expect(mockToWorld).toHaveBeenCalledWith(10, 20, 0, 0);
    });

    it('should apply offset to world point', () => {
      const worldPoint = new Vector3(100, 0, 200);
      const offset = new Vector3(50, 10, 75);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (worldPoint as any).add = jest.fn(
        (other: Vector3) =>
          new Vector3(worldPoint.x + other.x, worldPoint.y + other.y, worldPoint.z + other.z),
      );
      mockToWorld.mockReturnValue(worldPoint);
      mockGetWorldOffset.mockReturnValue(offset);

      const result = parser.getWorldPoint([10, 20], 5, 15);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(150);
      expect(result!.y).toBe(10);
      expect(result!.z).toBe(275);
      expect(mockToWorld).toHaveBeenCalledWith(10, 20, 5, 15);
    });

    it('should return null when resulting point has non-finite x coordinate', () => {
      const worldPoint = new Vector3(Number.NaN, 0, 200);
      mockToWorld.mockReturnValue(worldPoint);
      mockGetWorldOffset.mockReturnValue(null);

      const result = parser.getWorldPoint([10, 20], 0, 0);
      expect(result).toBeNull();
    });

    it('should return null when resulting point has non-finite z coordinate', () => {
      const worldPoint = new Vector3(100, 0, Number.POSITIVE_INFINITY);
      mockToWorld.mockReturnValue(worldPoint);
      mockGetWorldOffset.mockReturnValue(null);

      const result = parser.getWorldPoint([10, 20], 0, 0);
      expect(result).toBeNull();
    });

    it('should return null when offset causes non-finite coordinates', () => {
      const worldPoint = new Vector3(100, 0, 200);
      const offset = new Vector3(Number.NaN, 0, 100);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (worldPoint as any).add = jest.fn(
        (other: Vector3) =>
          new Vector3(worldPoint.x + other.x, worldPoint.y + other.y, worldPoint.z + other.z),
      );
      mockToWorld.mockReturnValue(worldPoint);
      mockGetWorldOffset.mockReturnValue(offset);

      const result = parser.getWorldPoint([10, 20], 0, 0);
      expect(result).toBeNull();
    });

    it('should correctly handle different lon0 and lat0 values', () => {
      mockToWorld.mockImplementation((lon: number, lat: number, lon0: number, lat0: number) => {
        return new Vector3(lon - lon0, 0, lat - lat0);
      });
      mockGetWorldOffset.mockReturnValue(null);

      const result = parser.getWorldPoint([30, 40], 10, 20);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(20);
      expect(result!.z).toBe(20);
    });

    it('should handle edge case with zero coordinates', () => {
      mockToWorld.mockReturnValue(new Vector3(0, 0, 0));
      mockGetWorldOffset.mockReturnValue(null);

      const result = parser.getWorldPoint([0, 0], 0, 0);
      expect(result).not.toBeNull();
      expect(result!.x).toBe(0);
      expect(result!.z).toBe(0);
    });
  });

  describe('integration tests', () => {
    it('should parse complex geojson and find focus point', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon * 100, 0, lat * 100);
      });
      mockGetWorldOffset.mockReturnValue(null);

      const data: GeoJSONFile = {
        features: [
          {
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [1, 2],
                  [2, 2],
                  [2, 3],
                  [1, 3],
                  [1, 2],
                ],
              ],
            },
          },
          {
            geometry: {
              type: 'Point',
              coordinates: [3, 4],
            },
          },
        ],
      };

      const parseResult = parser.parseGeoJSON(data);
      expect(parseResult.lon0).toBe(1);
      expect(parseResult.lat0).toBe(2);
      expect(parseResult.list).toHaveLength(2);

      const focusPoint = parser.findSceneFocusPoint(
        parseResult.list,
        parseResult.lon0!,
        parseResult.lat0!,
      );
      expect(focusPoint).not.toBeNull();
    });

    it('should handle real-world-like geojson data', () => {
      mockToWorld.mockImplementation((lon: number, lat: number) => {
        return new Vector3(lon, 0, lat);
      });

      const data: GeoJSONFile = {
        features: [
          {
            properties: { name: 'Building A', height: 50 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [10.5, 20.3],
                  [10.6, 20.3],
                  [10.6, 20.4],
                  [10.5, 20.4],
                  [10.5, 20.3],
                ],
              ],
            },
          },
          {
            properties: { name: 'Building B', height: 30 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [10.7, 20.5],
                  [10.8, 20.5],
                  [10.8, 20.6],
                  [10.7, 20.6],
                  [10.7, 20.5],
                ],
              ],
            },
          },
        ],
      };

      const parseResult = parser.parseGeoJSON(data);
      expect(parseResult.list).toHaveLength(2);
      expect(parseResult.lon0).toBe(10.5);
      expect(parseResult.lat0).toBe(20.3);

      const focusPoint = parser.findSceneFocusPoint(
        parseResult.list,
        parseResult.lon0!,
        parseResult.lat0!,
      );
      expect(focusPoint).not.toBeNull();
    });
  });
});
