// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { getGeoJsonToPlot } from '../../../../src/utils/apiResponseTransformer/getGeoJsonToPlot';
import { GeoJsonFeatureCollection } from '../../../../src/utils/apiResponseTransformer/extractGeoJsonProperties';

describe('getGeoJsonToPlot', () => {
  it('should return an array of properties for a valid GeoJSON', () => {
    const geojson: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Location A', value: 10 },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Location B', value: 20, category: 'test' },
        },
      ],
    };

    const result = getGeoJsonToPlot(geojson);

    expect(result.data).toEqual([
      { name: 'Location A', value: 10 },
      { name: 'Location B', value: 20, category: 'test' },
    ]);
    expect(result.errors).toEqual([]);
  });

  it('should return an empty properties array if GeoJSON has no features', () => {
    const geojson: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    const result = getGeoJsonToPlot(geojson);

    expect(result.data).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it('should return an error for invalid GeoJSON (not an object)', () => {
    const invalidGeojson = 'not a geojson' as any;

    const result = getGeoJsonToPlot(invalidGeojson);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual(['Invalid GeoJSON data']);
  });

  it('should return an error for invalid GeoJSON (missing type)', () => {
    const invalidGeojson = { features: [] } as any;

    const result = getGeoJsonToPlot(invalidGeojson);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual(['Invalid GeoJSON data']);
  });

  it('should return an error for invalid GeoJSON (incorrect type)', () => {
    const invalidGeojson = { type: 'Feature', features: [] } as any;

    const result = getGeoJsonToPlot(invalidGeojson);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual(['Invalid GeoJSON data']);
  });

  it('should return an error for invalid GeoJSON (features not an array)', () => {
    const invalidGeojson = { type: 'FeatureCollection', features: {} } as any;

    const result = getGeoJsonToPlot(invalidGeojson);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual(['Invalid GeoJSON data']);
  });

  it('should return an error for malformed feature (missing properties)', () => {
    const geojson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Location A', value: 10 },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    };

    // @ts-expect-error Testing malformed feature
    const result = getGeoJsonToPlot(geojson);

    expect(result.data).toEqual([{ name: 'Location A', value: 10 }]);
    expect(result.errors).toEqual([]);
  });
});
