// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  MapLibreErrorMessage,
  MapLibreErrorEvent,
} from '../../../src/components/Maps/maps.interfaces';
import {
  getMapLibreErrorDetails,
  getUniqueErrorMessages,
} from '../../../src/utils/mapLibreErrorsManager';

describe('getMapLibreErrorDetails', () => {
  it('should identify AJAXError and extract the domain from error.url', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'AJAXError: Not Found (404)',
        status: 404,
        url: 'https://maps.example.com/tiles/1/1/1.pbf',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'fetchError',
      domain: 'maps.example.com',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify SourceError and extract the domain from the underlying error', () => {
    const errorEvent: MapLibreErrorEvent = {
      sourceId: 'my-vector-source',
      error: {
        message: 'Internal Server Error',
        status: 500,
        url: 'https://data.example.org/source.json',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'sourceError',
      domain: 'data.example.org',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify CORSError and extract the domain from the message text', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message:
          "Access to fetch at 'https://cors-blocked.com/style.json' from origin has been blocked by CORS policy.",
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'corsError',
      domain: 'cors-blocked.com',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify StyleValidationError for a layer structure error', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'layers[10].id: missing required property "type"',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'styleError',
      domain: null,
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify styleError for a "failed to parse" error', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'failed to parse style',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'styleError',
      domain: null,
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify styleError for an expression error', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'expression parse error',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'styleError',
      domain: null,
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify webGLError for a context creation failure', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'failed to create webgl context',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'webGLError',
      domain: null,
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should return unknownError for a message that does not match any category', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'A very specific and unexpected error occurred.',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'unknownError',
      domain: null,
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should handle an empty error event gracefully', () => {
    const errorEvent: MapLibreErrorEvent = {};
    const expectedDetails: MapLibreErrorMessage = {
      type: 'unknownError',
      domain: null,
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should return a null domain if the URL in the error is malformed', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'AJAXError: Bad Request (0)',
        url: 'this-is-not-a-valid-url',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'fetchError',
      domain: null,
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should work with real errors', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        url: 'https://tiles.openfreemap.org/fonts/Noto Sans Bold/0-255.pbf',
        message:
          'AJAXError: Failed to fetch (0): https://tiles.openfreemap.org/fonts/Noto Sans Bold/0-255.pbf',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'fetchError',
      domain: 'tiles.openfreemap.org',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });
});

describe('getUniqueErrorMessages', () => {
  it('should return an array of unique error messages based on type and domain', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'fetchError', domain: 'example.com' },
      { type: 'corsError', domain: 'another.com' },
      { type: 'fetchError', domain: 'example.com' },
      { type: 'unknownError', domain: null },
      { type: 'unknownError', domain: null },
    ];

    const result = getUniqueErrorMessages(errorDetails);
    expect(result.length).toBeGreaterThan(0);
    expect(result.length).toBeLessThanOrEqual(errorDetails.length);
  });

  it('should return an empty array if no error details are provided', () => {
    const errorDetails: MapLibreErrorMessage[] = [];

    const result = getUniqueErrorMessages(errorDetails);
    expect(result).toEqual([]);
  });

  it('should handle error details with only one entry', () => {
    const errorDetails: MapLibreErrorMessage[] = [{ type: 'fetchError', domain: 'example.com' }];
    const result = getUniqueErrorMessages(errorDetails);
    expect(result.length).toBe(1);
    expect(result[0]).toEqual({ type: 'fetchError', domain: 'example.com' });
  });

  it('should deduplicate identical type and domain combinations', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'fetchError', domain: 'example.com' },
      { type: 'fetchError', domain: 'example.com' },
      { type: 'fetchError', domain: 'example.com' },
    ];
    const result = getUniqueErrorMessages(errorDetails);
    expect(result.length).toBe(1);
    expect(result[0]).toEqual({ type: 'fetchError', domain: 'example.com' });
  });

  it('should handle multiple entries with null domain', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'unknownError', domain: null },
      { type: 'unknownError', domain: null },
      { type: 'unknownError', domain: null },
    ];

    const result = getUniqueErrorMessages(errorDetails);
    expect(result.length).toBe(1);
    expect(result[0]).toEqual({ type: 'unknownError', domain: null });
  });

  it('should preserve all unique type and domain combinations', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'fetchError', domain: 'example.com' },
      { type: 'corsError', domain: 'blocked.com' },
      { type: 'styleError', domain: null },
      { type: 'webGLError', domain: null },
    ];

    const result = getUniqueErrorMessages(errorDetails);
    expect(result.length).toBe(4);
    expect(result).toContainEqual({ type: 'fetchError', domain: 'example.com' });
    expect(result).toContainEqual({ type: 'corsError', domain: 'blocked.com' });
    expect(result).toContainEqual({ type: 'styleError', domain: null });
    expect(result).toContainEqual({ type: 'webGLError', domain: null });
  });
});
