// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import * as GeoJSON from 'geojson';
import {
  ngsiLdToGeoJson,
  NgsiLdEntity,
} from '../../../../src/utils/apiResponseTransformer/ngsiLdToGeoJson';

describe('ngsiLdToGeoJson', () => {
  it('should transform a single NGSI-LD entity with Point geometry to GeoJSON FeatureCollection', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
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
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [-3.70379, 40.41677],
          },
          properties: {
            id: 'urn:ngsi-ld:Vehicle:A100',
            type: 'Vehicle',
            speed: 50,
            'setConfig.mode': 'auto',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform an array of NGSI-LD entities with various geometries', () => {
    const ngsiLdEntities: NgsiLdEntity[] = [
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
        id: 'urn:ngsi-ld:Road:R1',
        type: 'Road',
        location: {
          type: 'GeoProperty',
          value: {
            type: 'LineString',
            coordinates: [
              [-3.70379, 40.41677],
              [-3.704, 40.417],
            ],
          },
        },
        length: {
          value: 100,
          type: 'Property',
        },
      },
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
        id: 'urn:ngsi-ld:Park:P1',
        type: 'Park',
        hasLocation: {
          type: 'GeoProperty',
          value: {
            type: 'Polygon',
            coordinates: [
              [
                [-3.70379, 40.41677],
                [-3.70379, 40.41777],
                [-3.70479, 40.41777],
                [-3.70479, 40.41677],
                [-3.70379, 40.41677],
              ],
            ],
          },
        },
        area: {
          value: 1000,
          type: 'Property',
        },
      },
    ];

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              [-3.70379, 40.41677],
              [-3.704, 40.417],
            ],
          },
          properties: {
            id: 'urn:ngsi-ld:Road:R1',
            type: 'Road',
            length: 100,
          },
        },
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [-3.70379, 40.41677],
                [-3.70379, 40.41777],
                [-3.70479, 40.41777],
                [-3.70479, 40.41677],
                [-3.70379, 40.41677],
              ],
            ],
          },
          properties: {
            id: 'urn:ngsi-ld:Park:P1',
            type: 'Park',
            area: 1000,
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntities);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return null data and a summary error if an entity is missing geospatial attributes', () => {
    const ngsiLdEntities: NgsiLdEntity[] = [
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
        id: 'urn:ngsi-ld:Vehicle:A100',
        type: 'Vehicle',
        speed: {
          value: 50,
          type: 'Property',
        },
      },
    ];

    const result = ngsiLdToGeoJson(ngsiLdEntities);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if an entity has malformed geospatial attributes', () => {
    const ngsiLdEntities: NgsiLdEntity[] = [
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
        id: 'urn:ngsi-ld:Vehicle:A100',
        type: 'Vehicle',
        location: {
          type: 'GeoProperty',
          value: {
            type: 'Point',
            coordinates: 'invalid_coordinates',
          },
        } as any,
        speed: {
          value: 50,
          type: 'Property',
        },
      },
    ];

    const result = ngsiLdToGeoJson(ngsiLdEntities);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should transform simple properties correctly', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Sensor:S1',
      type: 'Sensor',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: [10, 20],
        },
      },
      temperature: 25,
      humidity: 60.5,
      status: 'active',
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [10, 20],
          },
          properties: {
            id: 'urn:ngsi-ld:Sensor:S1',
            type: 'Sensor',
            temperature: 25,
            humidity: 60.5,
            status: 'active',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform structured properties correctly', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Building:B1',
      type: 'Building',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: [30, 40],
        },
      },
      address: {
        type: 'Property',
        value: '123 Main St',
        unitCode: 'Street',
        observedAt: '2023-01-01T12:00:00Z',
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [30, 40],
          },
          properties: {
            id: 'urn:ngsi-ld:Building:B1',
            type: 'Building',
            address: '123 Main St',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform relationships correctly', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Room:R1',
      type: 'Room',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: [1, 1],
        },
      },
      hasSensor: {
        type: 'Relationship',
        object: 'urn:ngsi-ld:Sensor:S1',
        observedAt: '2023-01-01T12:00:00Z',
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [1, 1],
          },
          properties: {
            id: 'urn:ngsi-ld:Room:R1',
            type: 'Room',
            hasSensor: 'urn:ngsi-ld:Sensor:S1',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform complex properties correctly', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Device:D1',
      type: 'Device',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: [50, 60],
        },
      },
      settings: {
        type: 'Property',
        value: {
          mode: 'auto',
          thresholds: [10, 20, 30],
          config: {
            enabled: true,
            version: '1.0',
          },
        },
      },
      tags: ['sensor', 'outdoor'],
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [50, 60],
          },
          properties: {
            id: 'urn:ngsi-ld:Device:D1',
            type: 'Device',
            'settings.mode': 'auto',
            'settings.thresholds': [10, 20, 30],
            'settings.config.enabled': true,
            'settings.config.version': '1.0',
            tags: ['sensor', 'outdoor'],
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return an empty FeatureCollection for an empty array input', () => {
    const ngsiLdResponse: NgsiLdEntity[] = [];
    const result = ngsiLdToGeoJson(ngsiLdResponse);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual({ type: 'FeatureCollection', features: [] });
  });

  it('should return null data and an error for non-entity data input', () => {
    const nonEntityData = {
      someKey: 'someValue',
      anotherKey: 123,
    };

    const result = ngsiLdToGeoJson(nonEntityData as any);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'Invalid NGSI-LD response format. Expected a single entity or an array of entities.',
    ]);
  });

  it('should return null data and a summary error if some entities are invalid', () => {
    const mixedEntities: NgsiLdEntity[] = [
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
        id: 'urn:ngsi-ld:Vehicle:A100',
        type: 'Vehicle',
        location: {
          type: 'GeoProperty',
          value: {
            type: 'Point',
            coordinates: [-3.70379, 40.41677],
          },
        },
      },
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
        id: 'urn:ngsi-ld:Sensor:S1',
        type: 'Sensor',
      },
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
        id: 'urn:ngsi-ld:Building:B1',
        type: 'Building',
        location: {
          type: 'GeoProperty',
          value: {
            type: 'Polygon',
            coordinates: [
              [
                [-3.70379, 40.41677],
                [-3.70379, 40.41777],
                [-3.70479, 40.41777],
                [-3.70479, 40.41677],
                [-3.70379, 40.41677],
              ],
            ],
          },
        },
      },
    ];

    const result = ngsiLdToGeoJson(mixedEntities);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should handle direct GeoJSON geometry in location attribute', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Building:B1',
      type: 'Building',
      location: {
        type: 'Point',
        coordinates: [30, 40],
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [30, 40],
          },
          properties: {
            id: 'urn:ngsi-ld:Building:B1',
            type: 'Building',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform an entity with GeometryCollection correctly', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Area:A1',
      type: 'Area',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'GeometryCollection',
          geometries: [
            {
              type: 'Point',
              coordinates: [1, 1],
            },
            {
              type: 'LineString',
              coordinates: [
                [2, 2],
                [3, 3],
              ],
            },
          ],
        },
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'GeometryCollection',
            geometries: [
              {
                type: 'Point',
                coordinates: [1, 1],
              },
              {
                type: 'LineString',
                coordinates: [
                  [2, 2],
                  [3, 3],
                ],
              },
            ],
          },
          properties: {
            id: 'urn:ngsi-ld:Area:A1',
            type: 'Area',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return null data and a summary error if GeometryCollection is missing geometries', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Area:A2',
      type: 'Area',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'GeometryCollection',
          // Missing geometries property
        } as any,
      },
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if GeometryCollection geometries is not an array', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Area:A3',
      type: 'Area',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'GeometryCollection',
          geometries: 'not an array',
        } as any,
      },
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if GeometryCollection contains invalid nested geometries', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Area:A4',
      type: 'Area',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'GeometryCollection',
          geometries: [
            {
              type: 'Point',
              coordinates: 'invalid', // Malformed nested geometry
            } as any,
          ],
        },
      },
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if Point coordinates is not an array', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Sensor:S2',
      type: 'Sensor',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: 'not an array',
        } as any,
      },
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if LineString coordinates contains non-numeric values', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Road:R2',
      type: 'Road',
      location: {
        type: 'GeoProperty',
        value: {
          type: 'LineString',
          coordinates: [
            [1, 2],
            [3, 'invalid'],
          ],
        } as any,
      },
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error for non-object input to isValidGeoJSONGeometry', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Test:T1',
      type: 'Test',
      location: 'not an object' as any, // Primitive type for location
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error for object without type in isValidGeoJSONGeometry', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Test:T2',
      type: 'Test',
      location: {
        coordinates: [1, 2], // Missing type property
      } as any,
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should handle direct GeoJSON geometry in hasLocation attribute', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Building:B2',
      type: 'Building',
      hasLocation: {
        type: 'Point',
        coordinates: [40, 50],
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [40, 50],
          },
          properties: {
            id: 'urn:ngsi-ld:Building:B2',
            type: 'Building',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should handle GeoProperty in geo:hasGeometry attribute', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Building:B3',
      type: 'Building',
      'geo:hasGeometry': {
        type: 'GeoProperty',
        value: {
          type: 'Point',
          coordinates: [60, 70],
        },
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [60, 70],
          },
          properties: {
            id: 'urn:ngsi-ld:Building:B3',
            type: 'Building',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should handle direct GeoJSON geometry in geo:hasGeometry attribute', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Building:B4',
      type: 'Building',
      'geo:hasGeometry': {
        type: 'Point',
        coordinates: [80, 90],
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [80, 90],
          },
          properties: {
            id: 'urn:ngsi-ld:Building:B4',
            type: 'Building',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should handle properties that are objects but not NGSI-LD structured types', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Sensor:S3',
      type: 'Sensor',
      location: {
        type: 'Point',
        coordinates: [100, 110],
      },
      customData: {
        field1: 'value1',
        field2: 123,
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [100, 110],
          },
          properties: {
            id: 'urn:ngsi-ld:Sensor:S3',
            type: 'Sensor',
            'customData.field1': 'value1',
            'customData.field2': 123,
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return null data and a summary error if property transformation fails (e.g., malformed structured property)', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Device:D2',
      type: 'Device',
      location: {
        type: 'Point',
        coordinates: [10, 20],
      },
      malformedProperty: {
        type: 'Property',
        // Missing value key to trigger fallback
      } as any,
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should handle custom attribute types with a value key correctly', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:CustomEntity:C1',
      type: 'CustomEntity',
      location: {
        type: 'Point',
        coordinates: [120, 130],
      },
      customAttribute: {
        type: 'MyCustomType',
        value: 'customValue',
        additionalInfo: 'some data',
      },
    };

    const expectedGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [120, 130],
          },
          properties: {
            id: 'urn:ngsi-ld:CustomEntity:C1',
            type: 'CustomEntity',
            'customAttribute.type': 'MyCustomType',
            'customAttribute.value': 'customValue',
            'customAttribute.additionalInfo': 'some data',
          },
        },
      ],
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return null data and a summary error if a Relationship is missing its object key', () => {
    const ngsiLdEntity: NgsiLdEntity = {
      '@context': 'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld',
      id: 'urn:ngsi-ld:Room:R2',
      type: 'Room',
      location: {
        type: 'Point',
        coordinates: [1, 1],
      },
      hasSensor: {
        type: 'Relationship',
        // Missing object key
      } as any,
    };

    const result = ngsiLdToGeoJson(ngsiLdEntity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });
});
