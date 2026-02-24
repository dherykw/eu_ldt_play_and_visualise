// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  createErrorResponse,
  generateUnsupportedFormatError,
  decodeResponseBody,
  handleBaseDataType,
  handleGeoOrPlot,
} from '../../../../src/utils/apiResponseTransformer/getExpectedResponse.utils.js';
import { DataLayerDataType } from '../../../../src/types/dataLayer.types.js';
import {
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../../../src/utils/apiResponseAnalyzer/types.js';

const stringToArrayBuffer = (str: string) => {
  const buf = new ArrayBuffer(str.length);
  const bufView = new Uint8Array(buf);
  for (let i = 0; i < str.length; i += 1) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
};

describe('createErrorResponse', () => {
  it('should return an error response object with provided errors', () => {
    const errors = ['Error 1', 'Error 2'];
    const result = createErrorResponse(errors);
    expect(result).toEqual({
      data: null,
      errors: ['Error 1', 'Error 2'],
      properties: [],
      bounds: null,
    });
  });

  it('should return an error response object with an empty errors array if none are provided', () => {
    const result = createErrorResponse([]);
    expect(result).toEqual({
      data: null,
      errors: [],
      properties: [],
      bounds: null,
    });
  });
});

describe('generateUnsupportedFormatError', () => {
  it('should generate a plot unsupported format error message', () => {
    const specificType = SPECIFIC_TYPES.MAP_STYLE;
    const type = DataLayerDataType.PLOT;
    const result = generateUnsupportedFormatError(specificType, type);
    expect(result.errors).toEqual([
      `Unsupported plot format received: ${SPECIFIC_TYPES.MAP_STYLE}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, ${SPECIFIC_TYPES.NGSI_LD}, ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}, or ${SPECIFIC_TYPES.COLUMNAR_JSON}.`,
    ]);
  });

  it('should generate a geospatial unsupported format error message', () => {
    const specificType = SPECIFIC_TYPES.MAP_STYLE;
    const type = DataLayerDataType.GEO;
    const result = generateUnsupportedFormatError(specificType, type);
    expect(result.errors).toEqual([
      `Unsupported geospatial format received: ${SPECIFIC_TYPES.MAP_STYLE}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
    ]);
  });
});

describe('decodeResponseBody', () => {
  it('should decode ArrayBuffer to string for non-binary super type', () => {
    const body = stringToArrayBuffer('{"key": "value"}');
    const genericType = SUPER_TYPES.JSON_LIKE;
    const result = decodeResponseBody(body, genericType);
    expect(result.decodedBody).toEqual('{"key": "value"}');
    expect(result.errors).toEqual([]);
  });

  it('should return ArrayBuffer directly for binary super type', () => {
    const body = stringToArrayBuffer('binary data');
    const genericType = SUPER_TYPES.BINARY;
    const result = decodeResponseBody(body, genericType);
    expect(result.decodedBody).toEqual(body);
    expect(result.errors).toEqual([]);
  });

  it('should catch errors during decoding and return an error response', () => {
    const body = null as any;
    const genericType = SUPER_TYPES.JSON_LIKE;
    const result = decodeResponseBody(body, genericType);
    expect(result.decodedBody).toBeNull();
    expect(result.errors[0]).toContain('Failed to decode API response body');
  });
});

describe('handleBaseDataType', () => {
  it('should parse MapStyle JSON correctly', () => {
    const decodedBody = '{"version": 8, "sources": {}, "layers": []}';
    const specificType = SPECIFIC_TYPES.MAP_STYLE;
    const result = handleBaseDataType(decodedBody, specificType);
    expect(result.data).toEqual({ version: 8, sources: {}, layers: [] });
    expect(result.errors).toEqual([]);
  });

  it('should return an error for invalid MapStyle JSON', () => {
    const decodedBody = 'invalid json';
    const specificType = SPECIFIC_TYPES.MAP_STYLE;
    const result = handleBaseDataType(decodedBody, specificType);
    expect(result.data).toBeNull();
    expect(result.errors[0]).toContain(
      'Failed to parse MapStyle JSON: Unexpected token'
    );
  });

  it('should return an error for unsupported specific type', () => {
    const decodedBody = '{"type": "FeatureCollection"}';
    const specificType = SPECIFIC_TYPES.GEO_JSON as any;
    const result = handleBaseDataType(decodedBody, specificType);
    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      `Unsupported data type for BASE layer: ${SPECIFIC_TYPES.GEO_JSON}. Expected ${SPECIFIC_TYPES.MAP_STYLE}.`,
    ]);
  });
});

describe('handleGeoOrPlot', () => {
  // Since handleGeoOrPlot internally calls handleGeoDataProcessing, getGeoJsonToPlot, and getJsonToPlot,
  // these tests will rely on the actual implementation of those functions. This means the test will be more integration-like
  // rather than pure unit tests for handleGeoOrPlot in isolation.

  describe('DataLayerDataType.GEO', () => {
    it('should handle GeoJSON correctly for GEO layer', () => {
      const geoJsonData = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'test', value: 123 },
            geometry: { type: 'Point', coordinates: [0, 1] },
          },
        ],
      };

      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.GEO_JSON,
        JSON.stringify(geoJsonData),
        DataLayerDataType.GEO
      );

      expect(result).not.toBeNull();
      expect(result?.data).toEqual(geoJsonData);
      expect(result?.errors).toEqual([]);
      expect(result?.properties).toEqual(['name', 'value']);
      expect(result?.bounds).toEqual([0, 1, 0, 1]);
    });

    it('should return errors if GeoJSON is invalid for GEO layer', () => {
      const invalidGeoJson =
        '{ "type": "FeatureCollection", "features": "not-an-array" }';

      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.GEO_JSON,
        invalidGeoJson,
        DataLayerDataType.GEO
      );

      expect(result).not.toBeNull();
      expect(result?.data).toBeNull();
      expect(result?.errors).toEqual(['Invalid GeoJSON features']);
      expect(result?.properties).toEqual([]);
      expect(result?.bounds).toBeNull();
    });

    it('should return an error for unsupported DataLayerDataType in handleGeoData', () => {
      const geoJsonData = {
        type: 'FeatureCollection',
        features: [],
      };

      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.GEO_JSON,
        JSON.stringify(geoJsonData),
        'UNSUPPORTED_TYPE' as DataLayerDataType
      );

      expect(result).toEqual(
        createErrorResponse([
          `Unsupported DataLayerDataType: UNSUPPORTED_TYPE.`,
        ])
      );
    });
  });

  describe('DataLayerDataType.PLOT', () => {
    it('should handle GeoJSON correctly for PLOT layer', () => {
      const geoJsonData = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'test', value: 123 },
            geometry: { type: 'Point', coordinates: [0, 1] },
          },
        ],
      };
      const expectedPlotData = [{ name: 'test', value: 123 }];

      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.GEO_JSON,
        JSON.stringify(geoJsonData),
        DataLayerDataType.PLOT
      );

      expect(result).not.toBeNull();
      expect(result?.data).toEqual(expectedPlotData);
      expect(result?.errors).toEqual([]);
      expect(result?.properties).toEqual(['name', 'value']);
      expect(result?.bounds).toBeNull();
    });

    it('should handle ROW_ORIENTED_JSON correctly for PLOT layer', () => {
      const rowOrientedData = [
        { a: 1, b: 3 },
        { a: 2, b: 4 },
      ];

      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.ROW_ORIENTED_JSON,
        JSON.stringify(rowOrientedData),
        DataLayerDataType.PLOT
      );

      expect(result).not.toBeNull();
      expect(result?.data).toEqual(rowOrientedData);
      expect(result?.errors).toEqual([]);
      expect(result?.properties).toEqual(['a', 'b']);
      expect(result?.bounds).toBeNull();
    });

    it('should handle COLUMNAR_JSON correctly for PLOT layer', () => {
      const columnarData = { a: [1, 2], b: [3, 4] };
      const expectedTransformedData = [
        { a: 1, b: 3 },
        { a: 2, b: 4 },
      ];

      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.COLUMNAR_JSON,
        JSON.stringify(columnarData),
        DataLayerDataType.PLOT
      );

      expect(result).not.toBeNull();
      expect(result?.data).toEqual(expectedTransformedData);
      expect(result?.errors).toEqual([]);
      expect(result?.properties).toEqual(['a', 'b']);
      expect(result?.bounds).toBeNull();
    });

    it('should return an error if PLOT JSON parsing fails for ROW_ORIENTED_JSON', () => {
      const invalidJson = 'invalid json';
      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.ROW_ORIENTED_JSON,
        invalidJson,
        DataLayerDataType.PLOT
      );

      expect(result).toEqual(
        createErrorResponse([
          `Failed to parse PLOT JSON: Unexpected token 'i', "invalid json" is not valid JSON. Specific type: ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}.`,
        ])
      );
    });

    it('should return an error if PLOT JSON parsing fails for COLUMNAR_JSON', () => {
      const invalidJson = 'invalid json';
      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.COLUMNAR_JSON,
        invalidJson,
        DataLayerDataType.PLOT
      );

      expect(result).toEqual(
        createErrorResponse([
          `Failed to parse PLOT JSON: Unexpected token 'i', "invalid json" is not valid JSON. Specific type: ${SPECIFIC_TYPES.COLUMNAR_JSON}.`,
        ])
      );
    });

    it('should return an unsupported format error for PLOT layer', () => {
      const result = handleGeoOrPlot(
        SPECIFIC_TYPES.MAP_STYLE,
        '{}',
        DataLayerDataType.PLOT
      );

      expect(result).toEqual(
        generateUnsupportedFormatError(
          SPECIFIC_TYPES.MAP_STYLE,
          DataLayerDataType.PLOT
        )
      );
    });
  });

  it('should return null if specificType is not supported for GEO or PLOT', () => {
    const result = handleGeoOrPlot(
      SPECIFIC_TYPES.MAP_STYLE,
      '{}',
      DataLayerDataType.BASE
    );
    expect(result).toBeNull();
  });
});
