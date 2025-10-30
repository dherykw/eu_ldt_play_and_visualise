// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  extractGeoJsonProperties,
  GeoJsonFeatureCollection,
  GeoJsonPropertiesExtractionResult,
} from '../../../../src/utils/apiResponseTransformer/extractGeoJsonProperties';

describe('extractGeoJsonProperties', () => {
  it('should successfully extract non-geospatial properties from a valid GeoJSON FeatureCollection', () => {
    const input: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: {
            name: 'Location A',
            value: 100,
            'geo:json': { some: 'data' },
            hasLocation: true,
          },
        },
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              [1, 1],
              [2, 2],
            ],
          },
          properties: {
            id: 'feature-123',
            description: 'A line feature',
            coordinates: [30, 40],
          },
        },
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [0, 0],
                [0, 1],
                [1, 1],
                [1, 0],
                [0, 0],
              ],
            ],
          },
          properties: {
            category: 'urban',
            value: 200,
            bbox: [0, 0, 1, 1],
          },
        },
      ],
    };

    const expected: GeoJsonPropertiesExtractionResult = {
      properties: ['category', 'description', 'id', 'name', 'value'],
      errors: [],
    };

    const result = extractGeoJsonProperties(input);
    expect(result.errors).toEqual(expected.errors);
    expect(result.properties).toEqual(expected.properties);
  });

  it('should handle an empty GeoJSON FeatureCollection', () => {
    const input: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    const expected: GeoJsonPropertiesExtractionResult = {
      properties: [],
      errors: [],
    };

    const result = extractGeoJsonProperties(input);
    expect(result.errors).toEqual(expected.errors);
    expect(result.properties).toEqual(expected.properties);
  });

  it('should handle a GeoJSON FeatureCollection with features that have no properties', () => {
    const input: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: {},
        },
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              [1, 1],
              [2, 2],
            ],
          },
          properties: {},
        },
      ],
    };

    const expected: GeoJsonPropertiesExtractionResult = {
      properties: [],
      errors: [],
    };

    const result = extractGeoJsonProperties(input);
    expect(result.errors).toEqual(expected.errors);
    expect(result.properties).toEqual(expected.properties);
  });

  it('should handle a GeoJSON FeatureCollection with features that have only geospatial properties', () => {
    const input: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: {
            geometry: { some: 'data' },
            coordinates: [30, 40],
          },
        },
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              [1, 1],
              [2, 2],
            ],
          },
          properties: {
            bbox: [0, 0, 1, 1],
            location: { lat: 1, lon: 2 },
          },
        },
      ],
    };

    const expected: GeoJsonPropertiesExtractionResult = {
      properties: [],
      errors: [],
    };

    const result = extractGeoJsonProperties(input);
    expect(result.errors).toEqual(expected.errors);
    expect(result.properties).toEqual(expected.properties);
  });

  it('should return an error for invalid input (not a FeatureCollection)', () => {
    const input = {
      type: 'InvalidType',
      features: [],
    } as any; // Cast to any to simulate invalid input

    const expected: GeoJsonPropertiesExtractionResult = {
      properties: [],
      errors: ['Invalid GeoJSON'],
    };

    const result = extractGeoJsonProperties(input);
    expect(result.errors).toEqual(expected.errors);
    expect(result.properties).toEqual(expected.properties);
  });

  it('should return an error for malformed features', () => {
    const input: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: { name: 'Valid Feature' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: null, // Malformed feature: properties is null
        } as any,
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          // Missing properties
        } as any,
      ],
    };

    const expected: GeoJsonPropertiesExtractionResult = {
      properties: ['name'],
      errors: [
        'Malformed feature found in GeoJSON FeatureCollection.',
        'Malformed feature found in GeoJSON FeatureCollection.',
      ],
    };

    const result = extractGeoJsonProperties(input);
    expect(result.errors).toEqual(expected.errors);
    expect(result.properties).toEqual(expected.properties);
  });

  it('should ensure uniqueness and correct sorting of extracted feature names', () => {
    const input: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [1, 1] },
          properties: {
            b: 1,
            a: 2,
            c: 3,
          },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [2, 2] },
          properties: {
            c: 4,
            d: 5,
            a: 6,
          },
        },
      ],
    };

    const expected: GeoJsonPropertiesExtractionResult = {
      properties: ['a', 'b', 'c', 'd'],
      errors: [],
    };

    const result = extractGeoJsonProperties(input);
    expect(result.errors).toEqual(expected.errors);
    expect(result.properties).toEqual(expected.properties);
  });
});
