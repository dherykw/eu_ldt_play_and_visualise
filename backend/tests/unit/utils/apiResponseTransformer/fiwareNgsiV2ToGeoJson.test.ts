// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import * as GeoJSON from 'geojson';
import {
  fiwareNgsiV2ToGeoJson,
  FiwareNgsiV2Entity,
} from '../../../../src/utils/apiResponseTransformer/fiwareNgsiV2ToGeoJson';

describe('fiwareNgsiV2ToGeoJson', () => {
  it('should transform a single NGSI-v2 entity with Point geometry to GeoJSON FeatureCollection', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform an array of NGSI-v2 entities with various geometries', () => {
    const ngsiV2Entities: FiwareNgsiV2Entity[] = [
      {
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
        id: 'urn:ngsi-ld:Park:P1',
        type: 'Park',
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entities);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return null data and a summary error if an entity is missing location', () => {
    const ngsiV2Entities: FiwareNgsiV2Entity[] = [
      {
        id: 'urn:ngsi-ld:Vehicle:A100',
        type: 'Vehicle',
        speed: {
          value: 50,
          type: 'Property',
        },
      },
    ];

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entities);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if an entity has malformed location', () => {
    const ngsiV2Entities: FiwareNgsiV2Entity[] = [
      {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entities);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should transform simple properties correctly', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform structured properties correctly', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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
        metadata: {
          verified: {
            value: true,
            type: 'Boolean',
          },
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform complex properties correctly', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return an empty FeatureCollection for an empty array input', () => {
    const ngsiV2Response: FiwareNgsiV2Entity[] = [];
    const result = fiwareNgsiV2ToGeoJson(ngsiV2Response);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual({ type: 'FeatureCollection', features: [] });
  });

  it('should return null data and an error for non-entity data input', () => {
    const nonEntityData = {
      someKey: 'someValue',
      anotherKey: 123,
    };

    const result = fiwareNgsiV2ToGeoJson(nonEntityData as any);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'Invalid NGSI-v2 response format. Expected a single entity or an array of entities.',
    ]);
  });

  it('should return null data and a summary error if some entities are invalid', () => {
    const mixedEntities: FiwareNgsiV2Entity[] = [
      {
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
        id: 'urn:ngsi-ld:Sensor:S1',
        type: 'Sensor',
      },
      {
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

    const result = fiwareNgsiV2ToGeoJson(mixedEntities);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should handle direct GeoJSON geometry in location attribute', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);

    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should transform an entity with GeometryCollection correctly', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(expectedGeoJson);
  });

  it('should return null data and a summary error if GeometryCollection is missing geometries', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if GeometryCollection geometries is not an array', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if GeometryCollection contains invalid nested geometries', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if Point coordinates is not an array', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error if LineString coordinates contains non-numeric values', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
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

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error for non-object input to isValidGeoJSONGeometry', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
      id: 'urn:ngsi-ld:Test:T1',
      type: 'Test',
      location: 'not an object' as any, // Primitive type for location
    };

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });

  it('should return null data and a summary error for object without type in isValidGeoJSONGeometry', () => {
    const ngsiV2Entity: FiwareNgsiV2Entity = {
      id: 'urn:ngsi-ld:Test:T2',
      type: 'Test',
      location: {
        coordinates: [1, 2], // Missing type property
      } as any,
    };

    const result = fiwareNgsiV2ToGeoJson(ngsiV2Entity);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'GeoJSON transformation failed due to one or more invalid entities.',
    ]);
  });
});
