// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { analyzeResponse } from '../../../../src/utils/apiResponseAnalyzer/analyzeResponse';
import {
  RawApiResponse,
  DataTypeResult,
  SUPER_TYPES,
  SPECIFIC_TYPES,
  CONTENT_TYPES,
} from '../../../../src/utils/apiResponseAnalyzer/types';

describe('analyzeResponse', () => {
  const createMockResponse = (
    body: ArrayBuffer,
    headers: Record<string, string> = {}
  ): RawApiResponse => ({
    body,
    headers,
    errors: [],
  });

  it('should correctly dispatch and analyze a JSON_LIKE response', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify({ key: 'value' })).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.GENERIC_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze an NGSI-LD JSON response', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const ngsiLdPayload = {
      '@context':
        'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-contexts/json-ld-contexts-full.jsonld',
      id: 'urn:ngsi-ld:Vehicle:A456',
      type: 'Vehicle',
      brandName: {
        type: 'Property',
        value: 'Mercedes',
      },
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(ngsiLdPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.NGSI_LD
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });
  it('should correctly dispatch and analyze an NGSI-LD JSON response (array of entities)', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const ngsiLdArrayPayload = [
      {
        id: 'urn:ngsi-ld:air',
        type: 'AirQualityObserved',
        co: {
          type: 'Property',
          value: 10,
          observedAt: '2025-04-07T12:00:00Z',
          unitCode: 'GQ',
        },
        name: { type: 'Property', value: 'Test Air Entity' },
        location: {
          type: 'GeoProperty',
          value: { type: 'Point', coordinates: [10.4, -10.4] },
        },
        '@context': [
          'https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context-v1.8.jsonld',
        ],
      },
    ];
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(ngsiLdArrayPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.NGSI_LD
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a TileJSON response', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const tileJsonPayload = {
      tilejson: '2.2.0',
      tiles: ['http://example.com/{z}/{x}/{y}.png'],
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(tileJsonPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.TILE_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a GeoJSON response with application/vnd.geo+json content type', () => {
    const mockHeaders = {
      'content-type': CONTENT_TYPES.APPLICATION_VND_GEO_JSON,
    };
    const geoJsonPayload = {
      type: 'FeatureCollection',
      features: [],
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(geoJsonPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.GEO_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a GeoJSON response with application/geo+json content type', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_GEO_JSON };
    const geoJsonPayload = {
      type: 'FeatureCollection',
      features: [],
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(geoJsonPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.GEO_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a GeoJSON response with application/vnd.geo+json content type', () => {
    const mockHeaders = {
      'content-type': CONTENT_TYPES.APPLICATION_VND_GEO_JSON,
    };
    const geoJsonPayload = {
      type: 'FeatureCollection',
      features: [],
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(geoJsonPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.GEO_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a GeoJSON response with application/geo+json content type', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_GEO_JSON };
    const geoJsonPayload = {
      type: 'FeatureCollection',
      features: [],
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(geoJsonPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.GEO_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a Fiware NGSI V2 response (single entity)', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const fiwareNgsiV2Payload = {
      id: 'Room1',
      type: 'Room',
      temperature: {
        value: 23,
        type: 'Number',
      },
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(fiwareNgsiV2Payload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.FIWARE_NGSI_V2
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a Fiware NGSI V2 response (single entity with keyValues)', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const fiwareNgsiV2KeyValuesPayload = {
      id: 'Room1',
      type: 'Room',
      temperature: 23,
      pressure: 720,
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(fiwareNgsiV2KeyValuesPayload))
        .buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.FIWARE_NGSI_V2
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a Fiware NGSI V2 response (array of entities)', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const fiwareNgsiV2ArrayPayload = [
      {
        id: 'Room1',
        type: 'Room',
        temperature: {
          value: 23,
          type: 'Number',
        },
      },
      {
        id: 'Room2',
        type: 'Room',
        temperature: {
          value: 25,
          type: 'Number',
        },
      },
    ];
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(fiwareNgsiV2ArrayPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.FIWARE_NGSI_V2
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a Columnar JSON response', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const columnarJsonPayload = {
      col1: [1, 2, 3],
      col2: ['a', 'b', 'c'],
    };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(columnarJsonPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.COLUMNAR_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a Row-Oriented JSON response', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.APPLICATION_JSON };
    const rowOrientedJsonPayload = [
      { id: 1, name: 'Item A' },
      { id: 2, name: 'Item B' },
    ];
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify(rowOrientedJsonPayload)).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.ROW_ORIENTED_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly dispatch and analyze a BINARY response', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.IMAGE_PNG };
    const pngSignature = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const rawResponse = createMockResponse(pngSignature.buffer, mockHeaders);

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      CONTENT_TYPES.IMAGE_PNG
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.BINARY
    );
  });

  it('should correctly dispatch and analyze a TEXT response', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.TEXT_PLAIN };
    const rawResponse = createMockResponse(
      new TextEncoder().encode('plain text').buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.PLAIN_TEXT
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.TEXT
    );
  });

  it('should correctly dispatch and analyze a JSON response even if content-type is text/plain', () => {
    const mockHeaders = { 'content-type': CONTENT_TYPES.TEXT_PLAIN };
    const rawResponse = createMockResponse(
      new TextEncoder().encode(JSON.stringify({ key: 'value' })).buffer,
      mockHeaders
    );

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.GENERIC_JSON
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.JSON_LIKE
    );
  });

  it('should correctly analyze an empty response', () => {
    const rawResponse = createMockResponse(new ArrayBuffer(0), {});

    const result = analyzeResponse(rawResponse);

    expect(result.success).toBe(true);
    expect((result as { value: DataTypeResult }).value.specificType).toBe(
      SPECIFIC_TYPES.EMPTY
    );
    expect((result as { value: DataTypeResult }).value.genericType).toBe(
      SUPER_TYPES.EMPTY
    );
  });
});
