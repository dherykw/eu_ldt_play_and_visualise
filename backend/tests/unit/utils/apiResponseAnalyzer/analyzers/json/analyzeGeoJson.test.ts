// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../../../../../src/utils/apiResponseAnalyzer/types';
import { analyzeGeoJson } from '../../../../../../src/utils/apiResponseAnalyzer/analyzers/json/analyzeGeoJson';

describe('analyzeGeoJson', () => {
  it('should return success for a valid GeoJSON FeatureCollection', () => {
    const payload = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [102.0, 0.5],
          },
          properties: {
            prop0: 'value0',
          },
        },
      ],
    };
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.GEO_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid GeoJSON Feature', () => {
    const payload = {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [102.0, 0.5],
      },
      properties: {
        prop0: 'value0',
      },
    };
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.GEO_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid GeoJSON Point geometry', () => {
    const payload = {
      type: 'Point',
      coordinates: [102.0, 0.5],
    };
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.GEO_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid GeoJSON LineString geometry', () => {
    const payload = {
      type: 'LineString',
      coordinates: [
        [102.0, 0.0],
        [103.0, 1.0],
        [104.0, 0.0],
        [105.0, 1.0],
      ],
    };
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.GEO_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return failure if type is missing', () => {
    const payload = {
      coordinates: [102.0, 0.5],
    };
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure if type is not a string', () => {
    const payload = {
      type: 123,
      coordinates: [102.0, 0.5],
    };
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure if type is an unknown GeoJSON type', () => {
    const payload = {
      type: 'UnknownType',
      coordinates: [102.0, 0.5],
    };
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for an empty object', () => {
    const payload = {};
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (string)', () => {
    const payload = 'not a json' as unknown as Readonly<
      Record<string, unknown>
    >;
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (array)', () => {
    const payload = [1, 2, 3] as unknown as Readonly<Record<string, unknown>>;
    const result = analyzeGeoJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a Map Style JSON payload (not a GeoJSON)', () => {
    const mapStylePayload = {
      version: 8,
      sources: {
        'my-source': {
          type: 'vector',
          url: 'http://example.com/tiles.pbf',
        },
      },
      layers: [],
    };
    const result = analyzeGeoJson(mapStylePayload);
    expect(result.success).toBe(false);
  });

  it('should return failure if coordinates are a string', () => {
    const payload = {
      type: 'LineString',
      coordinates: JSON.stringify([
        [102.0, 0.0],
        [103.0, 1.0],
        [104.0, 0.0],
        [105.0, 1.0],
      ]),
    };
    const result = analyzeGeoJson(payload);
    expect(result).toEqual({ success: false });
  });
});
