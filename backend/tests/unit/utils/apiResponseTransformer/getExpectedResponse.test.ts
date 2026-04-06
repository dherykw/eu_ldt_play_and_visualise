// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  getExpectedResponse,
  getRawApiResponse,
} from '../../../../src/utils/apiResponseTransformer/getExpectedResponse';
import { DataLayerDataType } from '../../../../src/types/dataLayer.types';
import { SPECIFIC_TYPES } from '../../../../src/utils/apiResponseAnalyzer/types';
import { SourceType } from '../../../../src/types/dataSource.types';

const stringToArrayBuffer = (str: string) => {
  const buf = new ArrayBuffer(str.length);
  const bufView = new Uint8Array(buf);
  for (let i = 0; i < str.length; i += 1) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
};

describe('getExpectedResponse', () => {
  const mockHeaders = { 'content-type': 'application/json' };

  describe('DataLayerDataType.BASE', () => {
    it('should return MapStyle data when specificType is MapStyle', async () => {
      const mapStyleData = { version: 8, sources: {}, layers: [] };
      const mockBody = stringToArrayBuffer(JSON.stringify(mapStyleData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.BASE,
        SourceType.EXTERNAL
      );

      expect(result.data).toEqual(mapStyleData);
      expect(result.errors).toEqual([]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error for unsupported specificType for BASE layer', async () => {
      const geoJsonData = { type: 'FeatureCollection', features: [] };
      const mockBody = stringToArrayBuffer(JSON.stringify(geoJsonData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.BASE,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported data type for BASE layer: ${SPECIFIC_TYPES.GEO_JSON}. Expected ${SPECIFIC_TYPES.MAP_STYLE}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error if MapStyle JSON parsing fails', async () => {
      const mockBody = stringToArrayBuffer('invalid json');

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.BASE,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors[0]).toEqual(
        `Unsupported data type for BASE layer: PLAIN_TEXT. Expected MAP_STYLE.`
      );
      expect(result.properties).toEqual([]);
    });

    it('should return error if MapStyle JSON parsing fails (invalid JSON)', async () => {
      const invalidMapStyleJson =
        '{ "version": 8, "sources": {}, "layers": [], "invalid": }';
      const mockBody = stringToArrayBuffer(invalidMapStyleJson);

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.BASE,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported data type for BASE layer: PLAIN_TEXT. Expected ${SPECIFIC_TYPES.MAP_STYLE}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });
  });

  describe('DataLayerDataType.GEO', () => {
    it('should return GeoJson data and extract features when specificType is GeoJson', async () => {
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
            properties: { id: 'abc' },
            geometry: { type: 'Point', coordinates: [1, 1] },
          },
        ],
      };
      const mockBody = stringToArrayBuffer(JSON.stringify(geoJsonData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toEqual(geoJsonData);
      expect(result.errors).toEqual([]);
      expect(result.properties).toEqual(['id', 'name', 'value']);
      expect(result.bounds).toEqual([0, 0, 1, 1]);
    });

    it('should return GeoJson data transformed from FiwareNgsiV2 and extract features', async () => {
      const fiwareNgsiV2Data = {
        id: 'room1',
        type: 'Room',
        temperature: { value: 22, type: 'Number' },
        location: {
          type: 'GeoProperty',
          value: { type: 'Point', coordinates: [10, 20] },
        },
      };
      const expectedGeoJson = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [10, 20] },
            properties: { id: 'room1', type: 'Room', temperature: 22 },
          },
        ],
      };
      const mockBody = stringToArrayBuffer(JSON.stringify(fiwareNgsiV2Data));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toEqual(expectedGeoJson);
      expect(result.errors).toEqual([]);
      expect(result.properties).toEqual(['id', 'temperature', 'type']);
      expect(result.bounds).toEqual([10, 20, 10, 20]);
    });

    it('should return GeoJson data transformed from NgsiLd and extract features', async () => {
      const ngsiLdData = {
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
      };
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
      const mockBody = stringToArrayBuffer(JSON.stringify(ngsiLdData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toEqual(expectedGeoJson);
      expect(result.errors).toEqual([]);
      expect(result.properties).toEqual(['address', 'id', 'type']);
      expect(result.bounds).toEqual([30, 40, 30, 40]);
    });

    it('should return error if GeoJson JSON parsing fails (invalid JSON)', async () => {
      const invalidGeoJson =
        '{ "type": "FeatureCollection", "features": [], "invalid": }';
      const mockBody = stringToArrayBuffer(invalidGeoJson);

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported geospatial format received: PLAIN_TEXT. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error if FiwareNgsiV2 JSON parsing fails (invalid JSON)', async () => {
      const invalidFiwareNgsiV2Json =
        '{ "id": "room1", "type": "Room", "invalid": }';
      const mockBody = stringToArrayBuffer(invalidFiwareNgsiV2Json);

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported geospatial format received: PLAIN_TEXT. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error for unsupported specificType for GEO layer', async () => {
      const mapStyleData = { version: 8, sources: {}, layers: [] };
      const mockBody = stringToArrayBuffer(JSON.stringify(mapStyleData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported geospatial format received: ${SPECIFIC_TYPES.MAP_STYLE}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error for invalid GeoJSON coordinates format', async () => {
      const geoJsonData = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'test', value: 123 },
            geometry: { type: 'Point', coordinates: '[0, 0]' },
          },
          {
            type: 'Feature',
            properties: { id: 'abc' },
            geometry: { type: 'Point', coordinates: '[1, 1]' },
          },
        ],
      };
      const mockBody = stringToArrayBuffer(JSON.stringify(geoJsonData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual(['Invalid GeoJSON coordinates format']);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });
  });

  describe('DataLayerDataType.PLOT', () => {
    it('should return data and extract features when specificType is GeoJson', async () => {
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
            properties: { id: 'abc' },
            geometry: { type: 'Point', coordinates: [1, 1] },
          },
        ],
      };
      const mockBody = stringToArrayBuffer(JSON.stringify(geoJsonData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.data).toEqual([
        { name: 'test', value: 123 },
        { id: 'abc' },
      ]);
      expect(result.errors).toEqual([]);
      expect(result.properties).toEqual(['id', 'name', 'value']);
      expect(result.bounds).toEqual(null);
    });

    it('should return data and extract features when specificType is ROW_ORIENTED_JSON', async () => {
      const testData = [{ name: 'test', value: 123 }];
      const mockBody = stringToArrayBuffer(JSON.stringify(testData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.errors).toEqual([]);
      expect(result.data).toEqual(testData);
      expect(result.properties).toEqual(['name', 'value']);
      expect(result.bounds).toEqual(null);
    });

    it('should return data and extract features when specificType is ROW_ORIENTED_JSON with nested properties', async () => {
      const testData = [{ name: 'test', value: { info: { other: 'data' } } }];
      const mockBody = stringToArrayBuffer(JSON.stringify(testData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.errors).toEqual([]);
      expect(result.data).toEqual([ {name: 'test', 'value.info.other': 'data' } ]);
      expect(result.properties).toEqual(['name', 'value.info.other']);
      expect(result.bounds).toEqual(null);
    });

    it('should return data and extract features when specificType is COLUMNAR_JSON', async () => {
      const testData = {
        id: ['A1', 'A2', 'A3'],
        name: ['Item A', 'Item B', 'Item C'],
        value: [10, 20, 30],
      };
      const mockBody = stringToArrayBuffer(JSON.stringify(testData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.errors).toEqual([]);
      expect(result.data).toEqual([
        { id: 'A1', name: 'Item A', value: 10 },
        { id: 'A2', name: 'Item B', value: 20 },
        { id: 'A3', name: 'Item C', value: 30 },
      ]);
      expect(result.properties).toEqual(['id', 'name', 'value']);
      expect(result.bounds).toEqual(null);
    });

    it('should return error if ROW_ORIENTED_JSON parsing fails (invalid JSON)', async () => {
      const invalidRowOrientedJson =
        '[ { "name": "test", "value": 123, "invalid": } ]';
      const mockBody = stringToArrayBuffer(invalidRowOrientedJson);

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported plot format received: PLAIN_TEXT. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, ${SPECIFIC_TYPES.NGSI_LD}, ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}, or ${SPECIFIC_TYPES.COLUMNAR_JSON}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error if COLUMNAR_JSON parsing fails (invalid JSON)', async () => {
      const invalidColumnarJson =
        '{ "id": ["A1"], "name": ["Item A"], "invalid": }';
      const mockBody = stringToArrayBuffer(invalidColumnarJson);

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported plot format received: PLAIN_TEXT. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, ${SPECIFIC_TYPES.NGSI_LD}, ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}, or ${SPECIFIC_TYPES.COLUMNAR_JSON}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error for unsupported specificType for PLOT layer', async () => {
      const mapStyleData = { version: 8, sources: {}, layers: [] };
      const mockBody = stringToArrayBuffer(JSON.stringify(mapStyleData));

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported plot format received: ${SPECIFIC_TYPES.MAP_STYLE}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, ${SPECIFIC_TYPES.NGSI_LD}, ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}, or ${SPECIFIC_TYPES.COLUMNAR_JSON}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error if PLAIN_TEXT is received for PLOT layer', async () => {
      const plainTextData = 'this is plain text';
      const mockBody = stringToArrayBuffer(plainTextData);

      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.PLOT,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported plot format received: ${SPECIFIC_TYPES.PLAIN_TEXT}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, ${SPECIFIC_TYPES.NGSI_LD}, ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}, or ${SPECIFIC_TYPES.COLUMNAR_JSON}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });
  });

  describe('General Error Handling', () => {
    it('should return error if body is null', async () => {
      const result = await getExpectedResponse(
        null,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toContain(
        'Received null body from API response. Cannot proceed with analysis.'
      );
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error if analyzeResponse fails', async () => {
      const mockBody = stringToArrayBuffer('some binary data');
      const mockHeadersBinary = { 'content-type': 'text/plain' };

      const result = await getExpectedResponse(
        mockBody,
        mockHeadersBinary,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported geospatial format received: ${SPECIFIC_TYPES.PLAIN_TEXT}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return error if body decoding fails', async () => {
      const mockBody = new ArrayBuffer(8); // Invalid UTF-8 sequence
      const uint8 = new Uint8Array(mockBody);
      uint8[0] = 255;

      const result = await getExpectedResponse(
        mockBody,
        { 'content-type': 'text/plain' },
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual(['Failed to analyze API response type.']);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return an error for an unsupported DataLayerDataType', async () => {
      const mockBody = stringToArrayBuffer('{}');
      const mockHeadersForUnsupportedType = {
        'content-type': 'application/json',
      };

      const result = await getExpectedResponse(
        mockBody,
        mockHeadersForUnsupportedType,
        'UNSUPPORTED_TYPE' as DataLayerDataType,
        SourceType.EXTERNAL
      );

      expect(result.data).toBeNull();
      expect(result.errors).toContain(
        `Unsupported DataLayerDataType: UNSUPPORTED_TYPE.`
      );
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });

    it('should return an unsupported format error for binary data when GEO is expected', async () => {
      const mockBody = new ArrayBuffer(8);
      const result = await getExpectedResponse(
        mockBody,
        { 'content-type': 'application/octet-stream' },
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );
      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        `Unsupported geospatial format received: application/octet-stream. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
      ]);
    });

    it('should return error from handleGeoDataProcessing if GeoJSON is invalid', async () => {
      const invalidGeoJson = {
        type: 'FeatureCollection',
        features: 'not-an-array',
      };
      const mockBody = stringToArrayBuffer(JSON.stringify(invalidGeoJson));
      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EXTERNAL
      );
      expect(result.data).toBeNull();
      expect(result.errors).toEqual(['Invalid GeoJSON features']);
    });

    it('should return getRawApiResponse errors when EU_LDT_USE_CASES_SCENARIOS parsing fails', async () => {
      const mockBody = stringToArrayBuffer('invalid json');
      const mockHeaders = { 'content-type': 'application/json' };
      const result = await getExpectedResponse(
        mockBody,
        mockHeaders,
        DataLayerDataType.GEO,
        SourceType.EU_LDT_USE_CASES_SCENARIOS
      );

      expect(result.data).toBeNull();
      expect(result.errors).toEqual([
        'Failed to parse EU_LDT_USE_CASES_SCENARIOS body: Unexpected token \'i\', "invalid json" is not valid JSON',
      ]);
      expect(result.properties).toEqual([]);
      expect(result.bounds).toBeNull();
    });
  });
});

describe('getRawApiResponse', () => {
  it('should return a RawApiResponse object with the given body, headers, and sourceType', () => {
    const mockBody = stringToArrayBuffer('{}');
    const mockHeaders = { 'content-type': 'application/json' };
    const mockSourceType = SourceType.EXTERNAL;

    const result = getRawApiResponse(mockBody, mockHeaders, mockSourceType);

    expect(result).toStrictEqual({
      body: mockBody,
      headers: mockHeaders,
      errors: [],
    });
  });

  it('should return a RawApiResponse object with the given body, headers, and sourceType EU_LDT_USE_CASES_SCENARIOS', () => {
    const testData = { test: 'data' };
    const testBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [
          {
            name: 'test_output',
            datatype: 'BYTES',
            shape: [1],
            data: [JSON.stringify(testData)],
            parameters: {
              content_type: 'application/geo+json; charset=utf-8',
            },
          },
        ],
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));
    const mockHeaders = { 'content-type': 'application/json' };
    const mockSourceType = SourceType.EU_LDT_USE_CASES_SCENARIOS;

    const result = getRawApiResponse(mockBody, mockHeaders, mockSourceType);

    expect(result).toStrictEqual({
      body: stringToArrayBuffer(JSON.stringify(testData)),
      headers: mockHeaders,
      errors: [],
    });
  });

  it('should return an error if EU_LDT_USE_CASES_SCENARIOS body is invalid JSON', () => {
    const mockBody = stringToArrayBuffer('invalid json');
    const mockHeaders = { 'content-type': 'application/json' };
    const mockSourceType = SourceType.EU_LDT_USE_CASES_SCENARIOS;

    const result = getRawApiResponse(mockBody, mockHeaders, mockSourceType);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Failed to parse EU_LDT_USE_CASES_SCENARIOS body: Unexpected token \'i\', "invalid json" is not valid JSON',
    ]);
    expect(result.headers).toEqual(mockHeaders);
  });

  it('should return an error if EU_LDT_USE_CASES_SCENARIOS body is missing output', () => {
    const testBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [],
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));
    const mockHeaders = { 'content-type': 'application/json' };
    const mockSourceType = SourceType.EU_LDT_USE_CASES_SCENARIOS;

    const result = getRawApiResponse(mockBody, mockHeaders, mockSourceType);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Invalid EU_LDT_USE_CASES_SCENARIOS response format: invalid data output.',
    ]);
    expect(result.headers).toEqual(mockHeaders);
  });

  it('should return an error if EU_LDT_USE_CASES_SCENARIOS output data is empty', () => {
    const testBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [
          {
            name: 'predictions',
            datatype: 'BYTES',
            data: [],
            parameters: {
              content_type: 'application/geo+json; charset=utf-8',
            },
          },
        ],
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));
    const mockHeaders = { 'content-type': 'application/json' };
    const mockSourceType = SourceType.EU_LDT_USE_CASES_SCENARIOS;

    const result = getRawApiResponse(mockBody, mockHeaders, mockSourceType);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Invalid EU_LDT_USE_CASES_SCENARIOS response format: invalid data output.',
    ]);
    expect(result.headers).toEqual(mockHeaders);
  });

  it('should return an error if EU_LDT_USE_CASES_SCENARIOS output datatype is not BYTES', () => {
    const testData = { test: 'data' };
    const testBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [
          {
            name: 'predictions',
            datatype: 'STRING',
            shape: [1],
            data: [JSON.stringify(testData)],
            parameters: {
              content_type: 'application/geo+json; charset=utf-8',
            },
          },
        ],
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));
    const mockHeaders = { 'content-type': 'application/json' };
    const mockSourceType = SourceType.EU_LDT_USE_CASES_SCENARIOS;

    const result = getRawApiResponse(mockBody, mockHeaders, mockSourceType);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Invalid EU_LDT_USE_CASES_SCENARIOS response format: invalid data output.',
    ]);
    expect(result.headers).toEqual(mockHeaders);
  });
});
