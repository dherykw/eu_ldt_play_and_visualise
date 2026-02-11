// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { handleGeoDataProcessing } from '../../../../src/utils/apiResponseTransformer/handleGeoDataProcessing';
import { SPECIFIC_TYPES } from '../../../../src/utils/apiResponseAnalyzer/types';

describe('handleGeoDataProcessing', () => {
  it('should process valid GeoJSON and extract properties and bounds', () => {
    const geoJsonData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'test', value: 123 },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
        {
          type: 'Feature',
          properties: { id: 'abc', value: 456 },
          geometry: { type: 'Point', coordinates: [1, 1] },
        },
      ],
    };
    const decodedBody = JSON.stringify(geoJsonData);
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.GEO_JSON,
      decodedBody,
      []
    );
    expect(data).toEqual(geoJsonData);
    expect(features.sort()).toEqual(['id', 'name', 'value'].sort());
    expect(errors).toEqual([]);
    expect(bounds).toEqual([0, 0, 1, 1]);
  });

  it('should process valid FIWARE_NGSI_V2, transform to GeoJSON, and extract properties and bounds', () => {
    const fiwareNgsiV2Data = [
      {
        id: 'room1',
        type: 'Room',
        temperature: { value: 22, type: 'Number' },
        location: {
          type: 'GeoProperty',
          value: { type: 'Point', coordinates: [10, 20] },
        },
      },
      {
        id: 'room2',
        type: 'Room',
        pressure: { value: 1013, type: 'Number' },
        location: {
          type: 'GeoProperty',
          value: { type: 'Point', coordinates: [15, 25] },
        },
      },
    ];
    const decodedBody = JSON.stringify(fiwareNgsiV2Data);
    const expectedGeoJson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: {
            id: 'room1',
            type: 'Room',
            temperature: 22,
          },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [15, 25] },
          properties: {
            id: 'room2',
            type: 'Room',
            pressure: 1013,
          },
        },
      ],
    };

    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.FIWARE_NGSI_V2,
      decodedBody,
      []
    );
    expect(data).toEqual(expectedGeoJson);
    expect(features.sort()).toEqual(
      ['id', 'type', 'temperature', 'pressure'].sort()
    );
    expect(errors).toEqual([]);
    expect(bounds).toEqual([10, 20, 15, 25]);
  });

  it('should process valid NGSI_LD, transform to GeoJSON, and extract properties and bounds', () => {
    const ngsiLdData = [
      {
        '@context':
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-contexts/json-ld-contexts/geojson.jsonld',
        id: 'urn:ngsi-ld:Building:farm001',
        type: 'Building',
        location: {
          type: 'GeoProperty',
          value: { type: 'Point', coordinates: [30, 40] },
        },
        address: {
          type: 'Property',
          value: 'Some Address',
        },
      },
    ];
    const decodedBody = JSON.stringify(ngsiLdData);
    const expectedGeoJson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [30, 40] },
          properties: {
            id: 'urn:ngsi-ld:Building:farm001',
            type: 'Building',
            address: 'Some Address',
          },
        },
      ],
    };

    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.NGSI_LD,
      decodedBody,
      []
    );

    expect(data).toEqual(expectedGeoJson);
    expect(features.sort()).toEqual(['address', 'id', 'type'].sort());
    expect(errors).toEqual([]);
    expect(bounds).toEqual([30, 40, 30, 40]);
  });

  it('should return an error for invalid GeoJSON format', () => {
    const invalidGeoJson = '{"type": "FeatureCollection", "features": [,]';
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.GEO_JSON,
      invalidGeoJson,
      []
    );
    expect(data).toBeNull();
    expect(features).toEqual([]);
    expect(errors[0]).toContain('Failed to parse GeoJson or extract features');
    expect(bounds).toBeNull();
  });

  it('should return an error for invalid FIWARE_NGSI_V2 format', () => {
    const invalidFiware = '[{"id": "room1", "type":,}]';
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.FIWARE_NGSI_V2,
      invalidFiware,
      []
    );
    expect(data).toBeNull();
    expect(features).toEqual([]);
    expect(errors[0]).toContain(
      'Failed to transform FiwareNgsiV2 to GeoJson or extract features'
    );
    expect(bounds).toBeNull();
  });

  it('should return an error for invalid NGSI_LD format', () => {
    const invalidNgsiLd = '[{"id": "urn:1", "type":,}]';
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.NGSI_LD,
      invalidNgsiLd,
      []
    );
    expect(data).toBeNull();
    expect(features).toEqual([]);
    expect(errors[0]).toContain(
      'Failed to transform NgsiLd to GeoJson or extract features'
    );
    expect(bounds).toBeNull();
  });

  it('should return an error for an unsupported specificType', () => {
    const anyData = '{"key":"value"}';
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      'UNSUPPORTED_TYPE' as any,
      anyData,
      []
    );
    expect(data).toBeNull();
    expect(features).toEqual([]);
    expect(errors).toEqual([
      `Unsupported geospatial format received: UNSUPPORTED_TYPE. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
    ]);
    expect(bounds).toBeNull();
  });

  it('should append new errors to a pre-existing error list', () => {
    const initialErrors = ['This is a pre-existing error.'];
    const invalidGeoJson = '{"invalid"}';
    const { errors } = handleGeoDataProcessing(
      SPECIFIC_TYPES.GEO_JSON,
      invalidGeoJson,
      initialErrors
    );
    expect(errors.length).toBe(2);
    expect(errors[0]).toBe('This is a pre-existing error.');
    expect(errors[1]).toContain('Failed to parse GeoJson');
  });

  it('should handle GeoJSON data with no features array', () => {
    const geoJsonData = { type: 'FeatureCollection', name: 'test' };
    const decodedBody = JSON.stringify(geoJsonData);
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.GEO_JSON,
      decodedBody,
      []
    );
    expect(data).toBeNull();
    expect(features).toEqual([]);
    expect(errors).toEqual(['Invalid GeoJSON features']);
    expect(bounds).toBeNull();
  });

  it('should filter out invalid features (null, non-object, or wrong type)', () => {
    const geoJsonData = {
      type: 'FeatureCollection',
      features: [
        null,
        undefined,
        123,
        { type: 'Geometry', coordinates: [0, 0] },
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: [5, 5] },
        },
        {
          type: 'Feature',
          properties: { city: 'Madrid', population: 3223000 },
          geometry: { type: 'Point', coordinates: [-3.7038, 40.4168] },
        },
      ],
    };
    const decodedBody = JSON.stringify(geoJsonData);
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.GEO_JSON,
      decodedBody,
      []
    );

    expect(data).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: [5, 5] },
        },
        {
          type: 'Feature',
          properties: { city: 'Madrid', population: 3223000 },
          geometry: { type: 'Point', coordinates: [-3.7038, 40.4168] },
        },
      ],
    });
    expect(features).toEqual(['city', 'population']);
    expect(errors).toEqual([]);
    expect(bounds).toEqual([-3.7038, 5, 5, 40.4168]);
  });

  it('should return error when all features have invalid coordinates format', () => {
    const geoJsonData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'Building A', height: 50 },
          geometry: { type: 'Point', coordinates: '[10.5, 20.3]' },
        },
        {
          type: 'Feature',
          properties: { name: 'Building B', height: 75 },
          geometry: { type: 'Point', coordinates: '15, 25' },
        },
        {
          type: 'Feature',
          properties: { area: 'Zone 3' },
          geometry: {
            type: 'Polygon',
            coordinates: '[[0,0],[1,1],[1,0],[0,0]]',
          },
        },
      ],
    };
    const decodedBody = JSON.stringify(geoJsonData);
    const { data, features, errors, bounds } = handleGeoDataProcessing(
      SPECIFIC_TYPES.GEO_JSON,
      decodedBody,
      []
    );

    expect(data).toBeNull();
    expect(features).toEqual([]);
    expect(errors).toEqual(['Invalid GeoJSON coordinates format']);
    expect(bounds).toBeNull();
  });
});
