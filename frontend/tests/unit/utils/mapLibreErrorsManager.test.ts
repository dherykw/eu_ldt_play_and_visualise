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
      type: 'AJAXError',
      domain: 'maps.example.com',
      message: 'AJAXError: Not Found from maps.example.com',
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
      type: 'SourceError',
      domain: 'data.example.org',
      message: 'Internal Server Error from data.example.org',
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
      type: 'CORSError',
      domain: 'cors-blocked.com',
      message: 'CORSError: Blocked by CORS policy from cors-blocked.com',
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
      type: 'StyleValidationError',
      domain: null,
      message: 'layers[10].id: missing required property "type"',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify StyleValidationError for a "failed to parse" error', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'failed to parse style',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'StyleValidationError',
      domain: null,
      message: 'failed to parse style',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify StyleValidationError for an expression error', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'expression parse error',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'StyleValidationError',
      domain: null,
      message: 'expression parse error',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should identify WebGLError for a context creation failure', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'failed to create webgl context',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'WebGLError',
      domain: null,
      message: 'failed to create webgl context',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should return UnknownError for a message that does not match any category', () => {
    const errorEvent: MapLibreErrorEvent = {
      error: {
        message: 'A very specific and unexpected error occurred.',
      },
    };

    const expectedDetails: MapLibreErrorMessage = {
      type: 'UnknownError',
      domain: null,
      message: 'A very specific and unexpected error occurred.',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });

  it('should handle an empty error event gracefully', () => {
    const errorEvent: MapLibreErrorEvent = {};

    const expectedDetails: MapLibreErrorMessage = {
      type: 'UnknownError',
      domain: null,
      message: 'An unknown error occurred.',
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
      type: 'AJAXError',
      domain: null,
      message: 'AJAXError: Bad Request',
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
      type: 'AJAXError',
      domain: 'tiles.openfreemap.org',
      message: 'AJAXError: Failed to fetch from tiles.openfreemap.org',
    };

    expect(getMapLibreErrorDetails(errorEvent)).toEqual(expectedDetails);
  });
});

describe('getUniqueErrorMessages', () => {
  it('should return an array of unique error messages with their IDs', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'AJAXError', domain: 'example.com', message: 'Error 1 (example.com)' },
      { type: 'CORSError', domain: 'another.com', message: 'Error 2 (another.com)' },
      { type: 'AJAXError', domain: 'example.com', message: ' Error 1 (example.com)' },
      { type: 'UnknownError', domain: null, message: 'Error 3' },
      { type: 'UnknownError', domain: null, message: 'error 3' },
      { type: 'UnknownError', domain: null, message: 'Error   3' },
      { type: 'UnknownError', domain: null, message: 'Error (3)' },
      { type: 'UnknownError', domain: null, message: 'Error {3}' },
      { type: 'UnknownError', domain: null, message: 'Error - 3' },
    ];

    const expectedMessages = [
      { message: 'Error 1 (example.com)', id: 'error1examplecom' },
      { message: 'Error 2 (another.com)', id: 'error2anothercom' },
      { message: 'Error 3', id: 'error3' },
    ];

    expect(getUniqueErrorMessages(errorDetails)).toEqual(expectedMessages);
  });

  it('should return an empty array if no error details are provided', () => {
    const errorDetails: MapLibreErrorMessage[] = [];
    const expectedMessages: { message: string; id: string }[] = [];

    expect(getUniqueErrorMessages(errorDetails)).toEqual(expectedMessages);
  });

  it('should handle error details with only one message', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'AJAXError', domain: 'example.com', message: 'Single Error (example.com)' },
    ];
    const expectedMessages = [
      { message: 'Single Error (example.com)', id: 'singleerrorexamplecom' },
    ];

    expect(getUniqueErrorMessages(errorDetails)).toEqual(expectedMessages);
  });

  it('should handle error details with different messages but same type/domain', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'AJAXError', domain: 'example.com', message: 'Error A (example.com)' },
      { type: 'AJAXError', domain: 'example.com', message: 'Error B (example.com)' },
    ];
    const expectedMessages = [
      { message: 'Error A (example.com)', id: 'erroraexamplecom' },
      { message: 'Error B (example.com)', id: 'errorbexamplecom' },
    ];

    expect(getUniqueErrorMessages(errorDetails)).toEqual(expectedMessages);
  });

  it('should handle messages with leading/trailing spaces and different casing for ID generation', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'UnknownError', domain: null, message: '  Test Message  ' },
      { type: 'UnknownError', domain: null, message: 'test message' },
      { type: 'UnknownError', domain: null, message: 'TestMessage' },
    ];

    const expectedMessages = [{ message: 'Test Message', id: 'testmessage' }];

    expect(getUniqueErrorMessages(errorDetails)).toEqual(expectedMessages);
  });

  it('should remove parentheses, curly braces, and hyphens from the ID', () => {
    const errorDetails: MapLibreErrorMessage[] = [
      { type: 'UnknownError', domain: null, message: 'Error (with) parentheses' },
      { type: 'UnknownError', domain: null, message: 'Error {with} curly braces' },
      { type: 'UnknownError', domain: null, message: 'Error-with-hyphens' },
    ];

    const expectedMessages = [
      { message: 'Error (with) parentheses', id: 'errorwithparentheses' },
      { message: 'Error {with} curly braces', id: 'errorwithcurlybraces' },
      { message: 'Error-with-hyphens', id: 'errorwithhyphens' },
    ];

    expect(getUniqueErrorMessages(errorDetails)).toEqual(expectedMessages);
  });
});
