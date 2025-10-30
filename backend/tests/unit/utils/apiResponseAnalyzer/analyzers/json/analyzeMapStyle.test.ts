// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  SUPER_TYPES,
  SPECIFIC_TYPES,
} from '../../../../../../src/utils/apiResponseAnalyzer/types';
import { analyzeMapStyle } from '../../../../../../src/utils/apiResponseAnalyzer/analyzers/json/analyzeMapStyle';

describe('analyzeMapStyle', () => {
  it('should return success for a valid Map Style JSON with generic data', () => {
    const validMapStylePayload = {
      version: 8,
      name: 'Generic Style',
      metadata: {
        'app:custom_property': 'value',
      },
      sources: {
        'my-vector-source': {
          type: 'vector',
          url: 'http://example.com/tiles/{z}/{x}/{y}.pbf',
        },
        'my-raster-source': {
          type: 'raster',
          url: 'http://example.com/raster/{z}/{x}/{y}.png',
          tileSize: 256,
        },
      },
      sprite: 'http://example.com/sprites/mysprite',
      glyphs: 'http://example.com/fonts/{fontstack}/{range}.pbf',
      layers: [
        {
          id: 'background-layer',
          type: 'background',
          paint: {
            'background-color': '#FFFFFF',
          },
        },
        {
          id: 'road-layer',
          type: 'line',
          source: 'my-vector-source',
          'source-layer': 'roads',
          paint: {
            'line-color': '#000000',
            'line-width': 2,
          },
        },
      ],
    };

    const result = analyzeMapStyle(validMapStylePayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.MAP_STYLE);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a valid Map Style JSON with minimal required properties', () => {
    const minimalValidMapStylePayload = {
      version: 8,
      sources: {
        'minimal-source': {
          type: 'vector',
          url: 'http://example.com/minimal/{z}/{x}/{y}.pbf',
        },
      },
      layers: [
        {
          id: 'minimal-layer',
          type: 'fill',
          source: 'minimal-source',
        },
      ],
    };

    const result = analyzeMapStyle(minimalValidMapStylePayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.MAP_STYLE);
    }
  });

  it('should return failure if version is missing', () => {
    const invalidPayload = {
      sources: {},
      layers: [],
    };
    const result = analyzeMapStyle(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure if version is not 8', () => {
    const invalidPayload = {
      version: 7,
      sources: {},
      layers: [],
    };
    const result = analyzeMapStyle(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure if sources is missing', () => {
    const invalidPayload = {
      version: 8,
      layers: [],
    };
    const result = analyzeMapStyle(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure if sources is an array', () => {
    const invalidPayload = {
      version: 8,
      sources: [],
      layers: [],
    };
    const result = analyzeMapStyle(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure if layers is missing', () => {
    const invalidPayload = {
      version: 8,
      sources: {},
    };
    const result = analyzeMapStyle(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure if layers is not an array', () => {
    const invalidPayload = {
      version: 8,
      sources: {},
      layers: {},
    };
    const result = analyzeMapStyle(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure for an empty object', () => {
    const emptyPayload = {};
    const result = analyzeMapStyle(emptyPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a null payload', () => {
    const nullPayload = null as any; // Cast to any to allow null for testing purposes
    const result = analyzeMapStyle(nullPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload', () => {
    const nonObjectPayload = 'not a json' as any; // Cast to any for testing
    const result = analyzeMapStyle(nonObjectPayload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a GeoJSON payload (not a Map Style)', () => {
    const geoJsonPayload = {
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
    const result = analyzeMapStyle(geoJsonPayload);
    expect(result.success).toBe(false);
  });
});
