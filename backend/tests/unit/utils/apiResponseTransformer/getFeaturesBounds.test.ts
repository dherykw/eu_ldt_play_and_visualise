// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { Feature, Geometry, GeometryCollection } from 'geojson';
import {
  BoundingBox,
  getFeaturesBounds,
} from '../../../../src/utils/apiResponseTransformer/getFeaturesBounds.js';

type ExpectedFeature = Feature<
  Geometry | GeometryCollection,
  Record<string, unknown>
>;

describe('getFeaturesBounds', () => {
  it('should return null for an empty features array', () => {
    const features: ExpectedFeature[] = [];
    expect(getFeaturesBounds(features)).toBeNull();
  });

  it('should return null if all features have null geometry', () => {
    const featuresWithNull: Feature<null, Record<string, unknown>>[] = [
      { type: 'Feature', geometry: null, properties: {} },
      { type: 'Feature', geometry: null, properties: {} },
    ];
    expect(
      getFeaturesBounds(featuresWithNull as unknown as ExpectedFeature[])
    ).toBeNull();
  });

  it('should calculate bounds for a single Point feature', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Point',
          coordinates: [-10, 20],
        },
      },
    ];
    const expectedBounds: BoundingBox = [-10, 20, -10, 20];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should calculate bounds for multiple Point features', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: [-10, -20] },
      },
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: [30, 40] },
      },
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: [5, 5] },
      },
    ];
    const expectedBounds: BoundingBox = [-10, -20, 30, 40];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should calculate bounds for a LineString feature', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [
            [100, 0],
            [101, 1],
            [99, -1],
          ],
        },
      },
    ];
    const expectedBounds: BoundingBox = [99, -1, 101, 1];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should calculate bounds for a Polygon feature', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [10, 10],
              [10, 20],
              [20, 20],
              [20, 10],
              [10, 10],
            ],
          ],
        },
      },
    ];
    const expectedBounds: BoundingBox = [10, 10, 20, 20];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should return correct bounds for two features with identical geometry', () => {
    const identicalGeometry: Geometry = {
      type: 'Polygon',
      coordinates: [
        [
          [-10, -10],
          [-10, 10],
          [10, 10],
          [10, -10],
          [-10, -10],
        ],
      ],
    };
    const features: ExpectedFeature[] = [
      { type: 'Feature', properties: {}, geometry: identicalGeometry },
      { type: 'Feature', properties: {}, geometry: identicalGeometry },
    ];
    const expectedBounds: BoundingBox = [-10, -10, 10, 10];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should calculate bounds for a MultiPoint feature', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'MultiPoint',
          coordinates: [
            [-70, 45],
            [80, -50],
            [0, 0],
          ],
        },
      },
    ];
    const expectedBounds: BoundingBox = [-70, -50, 80, 45];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should calculate bounds for a MultiLineString feature', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'MultiLineString',
          coordinates: [
            [
              [10, 10],
              [20, 20],
            ],
            [
              [-10, -10],
              [-20, -20],
            ],
          ],
        },
      },
    ];
    const expectedBounds: BoundingBox = [-20, -20, 20, 20];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should calculate bounds for a MultiPolygon feature', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'MultiPolygon',
          coordinates: [
            [
              [
                [0, 0],
                [0, 1],
                [1, 1],
                [1, 0],
                [0, 0],
              ],
            ],
            [
              [
                [10, 10],
                [10, 11],
                [11, 11],
                [11, 10],
                [10, 10],
              ],
            ],
          ],
        },
      },
    ];
    const expectedBounds: BoundingBox = [0, 0, 11, 11];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should calculate bounds for a mix of different geometry types, ignoring null geometries', () => {
    const featuresWithGeom: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: [-180, -90] },
      },
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [10, 10],
              [10, 20],
              [20, 20],
              [20, 10],
              [10, 10],
            ],
          ],
        },
      },
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [
            [170, 85],
            [175, 88],
          ],
        },
      },
    ];
    const featuresWithNull: Feature<null, Record<string, unknown>>[] = [
      { type: 'Feature', properties: {}, geometry: null },
    ];
    const allFeatures = [...featuresWithGeom, ...featuresWithNull];
    const expectedBounds: BoundingBox = [-180, -90, 175, 88];
    expect(
      getFeaturesBounds(allFeatures as unknown as ExpectedFeature[])
    ).toEqual(expectedBounds);
  });

  it('should calculate bounds for a GeometryCollection', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'GeometryCollection',
          geometries: [
            { type: 'Point', coordinates: [0, 0] },
            {
              type: 'LineString',
              coordinates: [
                [-10, -10],
                [10, 10],
              ],
            },
          ],
        },
      },
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Point',
          coordinates: [20, -20],
        },
      },
    ];
    const expectedBounds: BoundingBox = [-10, -20, 20, 10];
    expect(getFeaturesBounds(features)).toEqual(expectedBounds);
  });

  it('should return null for unknown geometry types if no other valid geometries exist', () => {
    const features: ExpectedFeature[] = [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'UnknownGeometryType' as 'Point',
          coordinates: [],
        },
      },
    ];
    expect(getFeaturesBounds(features)).toBeNull();
  });
});
