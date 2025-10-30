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
import { analyzeTileJson } from '../../../../../../src/utils/apiResponseAnalyzer/analyzers/json/analyzeTileJson';

describe('analyzeTileJson', () => {
  it('should return success for a valid TileJSON payload', () => {
    const payload = {
      tilejson: '2.2.0',
      name: 'Example TileJSON',
      tiles: ['http://example.com/{z}/{x}/{y}.png'],
      attribution: 'P&V contributors',
      minzoom: 0,
      maxzoom: 10,
    };
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.TILE_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return success for a minimal valid TileJSON payload', () => {
    const payload = {
      tiles: ['http://example.com/{z}/{x}/{y}.png'],
    };
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.specificType).toBe(SPECIFIC_TYPES.TILE_JSON);
      expect(result.value.genericType).toBe(SUPER_TYPES.JSON_LIKE);
    }
  });

  it('should return failure if tiles array is missing', () => {
    const payload = {
      tilejson: '2.2.0',
      name: 'Example TileJSON',
    };
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure if tiles is not an array', () => {
    const payload = {
      tiles: 'http://example.com/{z}/{x}/{y}.png',
    };
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure if tiles array contains non-string elements', () => {
    const payload = {
      tiles: ['http://example.com/{z}/{x}/{y}.png', 123],
    };
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for an empty object', () => {
    const payload = {};
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (string)', () => {
    const payload = 'not a json' as unknown as Readonly<
      Record<string, unknown>
    >;
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a non-object payload (array)', () => {
    const payload = [1, 2, 3] as unknown as Readonly<Record<string, unknown>>;
    const result = analyzeTileJson(payload);
    expect(result.success).toBe(false);
  });

  it('should return failure for a Map Style JSON payload (not a TileJSON)', () => {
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
    const result = analyzeTileJson(mapStylePayload);
    expect(result.success).toBe(false);
  });
});
