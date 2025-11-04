// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { Geometry } from 'geojson';
import {
  isValidGeoJSONGeometry,
  flattenObject,
  processEntityProperties,
} from '../../../../src/utils/apiResponseTransformer/commonGeoJsonUtils';

describe('isValidGeoJSONGeometry', () => {
  it('should return true for a valid Point geometry', () => {
    const geometry: Geometry = {
      type: 'Point',
      coordinates: [0, 1],
    };
    expect(isValidGeoJSONGeometry(geometry)).toBe(true);
  });

  it('should return true for a valid LineString geometry', () => {
    const geometry: Geometry = {
      type: 'LineString',
      coordinates: [
        [0, 1],
        [2, 3],
      ],
    };
    expect(isValidGeoJSONGeometry(geometry)).toBe(true);
  });

  it('should return true for a valid Polygon geometry', () => {
    const geometry: Geometry = {
      type: 'Polygon',
      coordinates: [
        [
          [0, 1],
          [2, 3],
          [4, 5],
          [0, 1],
        ],
      ],
    };
    expect(isValidGeoJSONGeometry(geometry)).toBe(true);
  });

  it('should return true for a valid MultiPoint geometry', () => {
    const geometry: Geometry = {
      type: 'MultiPoint',
      coordinates: [
        [0, 1],
        [2, 3],
      ],
    };
    expect(isValidGeoJSONGeometry(geometry)).toBe(true);
  });

  it('should return true for a valid MultiLineString geometry', () => {
    const geometry: Geometry = {
      type: 'MultiLineString',
      coordinates: [
        [
          [0, 1],
          [2, 3],
        ],
        [
          [4, 5],
          [6, 7],
        ],
      ],
    };
    expect(isValidGeoJSONGeometry(geometry)).toBe(true);
  });

  it('should return true for a valid MultiPolygon geometry', () => {
    const geometry: Geometry = {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [0, 1],
            [2, 3],
            [4, 5],
            [0, 1],
          ],
        ],
        [
          [
            [6, 7],
            [8, 9],
            [10, 11],
            [6, 7],
          ],
        ],
      ],
    };
    expect(isValidGeoJSONGeometry(geometry)).toBe(true);
  });

  it('should return true for a valid GeometryCollection with valid geometries', () => {
    const geometry: Geometry = {
      type: 'GeometryCollection',
      geometries: [
        {
          type: 'Point',
          coordinates: [0, 1],
        },
        {
          type: 'LineString',
          coordinates: [
            [2, 3],
            [4, 5],
          ],
        },
      ],
    };
    expect(isValidGeoJSONGeometry(geometry)).toBe(true);
  });

  // Test cases for invalid geometries
  it('should return false for a non-object input', () => {
    expect(isValidGeoJSONGeometry(null)).toBe(false);
    expect(isValidGeoJSONGeometry(undefined)).toBe(false);
    expect(isValidGeoJSONGeometry('string' as any)).toBe(false);
    expect(isValidGeoJSONGeometry(123 as any)).toBe(false);
    expect(isValidGeoJSONGeometry([] as any)).toBe(false);
  });

  it('should return false for an object missing the type property', () => {
    const geometry = {
      coordinates: [0, 1],
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for an unknown geometry type', () => {
    const geometry = {
      type: 'UnknownType',
      coordinates: [0, 1],
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a geometry with coordinates missing the coordinates property', () => {
    const geometry = {
      type: 'Point',
      // Missing coordinates
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a geometry with coordinates where coordinates is not an array', () => {
    const geometry = {
      type: 'Point',
      coordinates: 'invalid',
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a Point with non-numeric coordinates', () => {
    const geometry = {
      type: 'Point',
      coordinates: [10, 'invalid'],
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a LineString with non-numeric nested coordinates', () => {
    const geometry = {
      type: 'LineString',
      coordinates: [
        [10, 20],
        [30, 'invalid'],
      ],
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a Polygon with non-numeric deeply nested coordinates', () => {
    const geometry = {
      type: 'Polygon',
      coordinates: [
        [
          [10, 20],
          [30, 40],
          [50, 'invalid'],
          [10, 20],
        ],
      ],
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a GeometryCollection missing the geometries property', () => {
    const geometry = {
      type: 'GeometryCollection',
      // Missing geometries
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a GeometryCollection where geometries is not an array', () => {
    const geometry = {
      type: 'GeometryCollection',
      geometries: 'not an array',
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a GeometryCollection with invalid nested geometries', () => {
    const geometry = {
      type: 'GeometryCollection',
      geometries: [
        {
          type: 'Point',
          coordinates: [1, 'invalid'],
        },
      ],
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });

  it('should return false for a GeometryCollection with a nested geometry missing type', () => {
    const geometry = {
      type: 'GeometryCollection',
      geometries: [
        {
          coordinates: [0, 1],
        },
      ],
    };
    expect(isValidGeoJSONGeometry(geometry as any)).toBe(false);
  });
});

describe('flattenObject', () => {
  it('should flatten a simple nested object', () => {
    const obj = {
      a: 1,
      b: {
        c: 2,
        d: 3,
      },
    };
    const expected = {
      a: 1,
      'b.c': 2,
      'b.d': 3,
    };
    expect(flattenObject(obj)).toEqual(expected);
  });

  it('should flatten a deeply nested object', () => {
    const obj = {
      a: 1,
      b: {
        c: 2,
        d: {
          e: 3,
          f: 4,
        },
      },
      g: 5,
    };
    const expected = {
      a: 1,
      'b.c': 2,
      'b.d.e': 3,
      'b.d.f': 4,
      g: 5,
    };
    expect(flattenObject(obj)).toEqual(expected);
  });

  it('should handle objects with arrays without flattening them', () => {
    const obj = {
      a: 1,
      b: {
        c: [2, 3],
        d: {
          e: 'test',
        },
      },
    };
    const expected = {
      a: 1,
      'b.c': [2, 3],
      'b.d.e': 'test',
    };
    expect(flattenObject(obj)).toEqual(expected);
  });

  it('should handle objects with null or undefined values', () => {
    const obj = {
      a: 1,
      b: null,
      c: {
        d: undefined,
        e: 5,
      },
    };
    const expected = {
      a: 1,
      b: null,
      'c.d': undefined,
      'c.e': 5,
    };
    expect(flattenObject(obj)).toEqual(expected);
  });

  it('should return the same object if no nesting', () => {
    const obj = {
      a: 1,
      b: 'hello',
      c: true,
    };
    expect(flattenObject(obj)).toEqual(obj);
  });

  it('should handle an empty object', () => {
    const obj = {};
    expect(flattenObject(obj)).toEqual({});
  });

  it('should handle objects with mixed types', () => {
    const obj = {
      id: 'entity1',
      type: 'Vehicle',
      location: {
        type: 'Point',
        coordinates: [10, 20],
      },
      speed: 50,
      settings: {
        mode: 'auto',
        thresholds: [10, 50],
        config: {
          enabled: true,
          version: '1.0',
        },
      },
      tags: ['sensor', 'outdoor'],
    };
    const expected = {
      id: 'entity1',
      type: 'Vehicle',
      'location.type': 'Point',
      'location.coordinates': [10, 20],
      speed: 50,
      'settings.mode': 'auto',
      'settings.thresholds': [10, 50],
      'settings.config.enabled': true,
      'settings.config.version': '1.0',
      tags: ['sensor', 'outdoor'],
    };
    expect(flattenObject(obj)).toEqual(expected);
  });
});

describe('processEntityProperties', () => {
  const valueExtractor = (key: string, value: unknown) => {
    if (
      typeof value === 'object' &&
      value !== null &&
      'value' in value &&
      typeof (value as any).value !== 'object'
    ) {
      return (value as any).value;
    }
    return value;
  };

  it('should process entity properties, excluding specified keys and extracting values', () => {
    const entity = {
      id: 'urn:ngsi-ld:Vehicle:A100',
      type: 'Vehicle',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: [-3.70379, 40.41677],
        },
      },
      speed: {
        value: 50,
        type: 'Property',
      },
      setConfig: {
        value: { mode: 'auto' },
        type: 'Property',
      },
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
    };
    const excludedKeys = new Set(['location', '@context']);
    const expected = {
      id: 'urn:ngsi-ld:Vehicle:A100',
      type: 'Vehicle',
      speed: 50,
      'setConfig.type': 'Property',
      'setConfig.value.mode': 'auto',
    };
    expect(
      processEntityProperties(entity, excludedKeys, valueExtractor)
    ).toEqual(expected);
  });

  it('should handle entities with no excluded keys', () => {
    const entity = {
      name: 'Test',
      value: 100,
    };
    const excludedKeys = new Set<string>();
    const expected = {
      name: 'Test',
      value: 100,
    };
    expect(
      processEntityProperties(entity, excludedKeys, valueExtractor)
    ).toEqual(expected);
  });

  it('should handle entities where all keys are excluded', () => {
    const entity = {
      id: 'test',
      type: 'test',
    };
    const excludedKeys = new Set(['id', 'type']);
    const expected = {};
    expect(
      processEntityProperties(entity, excludedKeys, valueExtractor)
    ).toEqual(expected);
  });

  it('should handle properties that are not objects and not excluded', () => {
    const entity = {
      id: 'simple',
      name: 'Simple Name',
      age: 30,
    };
    const excludedKeys = new Set(['id']);
    const expected = {
      name: 'Simple Name',
      age: 30,
    };
    expect(
      processEntityProperties(entity, excludedKeys, valueExtractor)
    ).toEqual(expected);
  });

  it('should flatten nested objects within properties if valueExtractor returns an object', () => {
    const entity = {
      id: 'complex',
      details: {
        value: {
          level1: {
            level2: 'data',
          },
        },
        type: 'Property',
      },
    };
    const excludedKeys = new Set(['id']);
    const expected = {
      'details.type': 'Property',
      'details.value.level1.level2': 'data',
    };
    expect(
      processEntityProperties(entity, excludedKeys, valueExtractor)
    ).toEqual(expected);
  });

  it('should handle properties with null or undefined values', () => {
    const entity = {
      id: 'nullUndefined',
      prop1: null,
      prop2: undefined,
      prop3: {
        value: null,
        type: 'Property',
      },
    };
    const excludedKeys = new Set(['id']);
    const expected = {
      prop1: null,
      prop2: undefined,
      'prop3.type': 'Property',
      'prop3.value': null,
    };
    expect(
      processEntityProperties(entity, excludedKeys, valueExtractor)
    ).toEqual(expected);
  });

  it('should handle relationships correctly', () => {
    const entity = {
      id: 'room1',
      type: 'Room',
      hasSensor: {
        type: 'Relationship',
        object: 'urn:ngsi-ld:Sensor:S1',
      },
    };
    const excludedKeys = new Set(['id']);
    const expected = {
      type: 'Room',
      'hasSensor.type': 'Relationship',
      'hasSensor.object': 'urn:ngsi-ld:Sensor:S1',
    };
    expect(
      processEntityProperties(entity, excludedKeys, valueExtractor)
    ).toEqual(expected);
  });
});
