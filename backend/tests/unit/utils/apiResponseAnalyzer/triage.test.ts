// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { triageResponse } from '../../../../src/utils/apiResponseAnalyzer/triage';
import {
  RawApiResponse,
  SUPER_TYPES,
  CONTENT_TYPES,
  SPECIFIC_TYPES,
} from '../../../../src/utils/apiResponseAnalyzer/types';

describe('triageResponse', () => {
  const textToArrayBuffer = (text: string): ArrayBuffer =>
    new TextEncoder().encode(text).buffer;

  const createMockResponse = (
    body: ArrayBuffer,
    headers: Record<string, string> = {}
  ): RawApiResponse => ({
    body,
    headers,
    errors: [],
  });

  it('should classify an empty response as EMPTY', () => {
    const response = createMockResponse(new ArrayBuffer(0));
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.EMPTY);
    expect(result.payload).toEqual(new ArrayBuffer(0));
  });

  it('should classify JSON with application/json header as JSON_LIKE', () => {
    const jsonString = JSON.stringify({ key: 'value' });
    const response = createMockResponse(textToArrayBuffer(jsonString), {
      'content-type': CONTENT_TYPES.APPLICATION_JSON,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.JSON_LIKE);
    expect(result.payload).toEqual({ key: 'value' });
  });

  it('should classify JSON with text header as JSON_LIKE', () => {
    const jsonString = JSON.stringify({ key: 'value' });
    const response = createMockResponse(textToArrayBuffer(jsonString), {
      'content-type': CONTENT_TYPES.TEXT_PLAIN,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.JSON_LIKE);
    expect(result.payload).toEqual({ key: 'value' });
  });

  it('should classify JSON with application/vnd.geo+json header as JSON_LIKE', () => {
    const jsonString = JSON.stringify({
      type: 'FeatureCollection',
      features: [],
    });
    const response = createMockResponse(textToArrayBuffer(jsonString), {
      'content-type': CONTENT_TYPES.APPLICATION_VND_GEO_JSON,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.JSON_LIKE);
    expect(result.payload).toEqual({ type: 'FeatureCollection', features: [] });
  });

  it('should classify JSON with application/geo+json header as JSON_LIKE', () => {
    const jsonString = JSON.stringify({
      type: 'FeatureCollection',
      features: [],
    });
    const response = createMockResponse(textToArrayBuffer(jsonString), {
      'content-type': CONTENT_TYPES.APPLICATION_GEO_JSON,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.JSON_LIKE);
    expect(result.payload).toEqual({ type: 'FeatureCollection', features: [] });
  });

  it('should classify plain text with text/plain header as TEXT', () => {
    const textString = 'hello world';
    const response = createMockResponse(textToArrayBuffer(textString), {
      'content-type': CONTENT_TYPES.TEXT_PLAIN,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.TEXT);
    expect(result.payload).toBe(textString);
  });

  it('should classify binary with application/octet-stream header as BINARY', () => {
    const binaryData = new Uint8Array([1, 2, 3, 4]).buffer;
    const response = createMockResponse(binaryData, {
      'content-type': SPECIFIC_TYPES.APPLICATION_OCTET_STREAM,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.BINARY);
    expect(result.payload).toEqual(binaryData);
  });

  it('should infer JSON_LIKE if content-type is missing but payload is valid JSON', () => {
    const jsonString = JSON.stringify({ data: [1, 2] });
    const response = createMockResponse(textToArrayBuffer(jsonString));
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.JSON_LIKE);
    expect(result.payload).toEqual({ data: [1, 2] });
  });

  it('should infer TEXT if content-type is missing and payload is plain text', () => {
    const textString = 'just some text';
    const response = createMockResponse(textToArrayBuffer(textString));
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.TEXT);
    expect(result.payload).toBe(textString);
  });

  it('should infer BINARY if content-type is missing and payload is not decodable text', () => {
    const binaryData = new Uint8Array([0xff, 0xfe, 0xfd, 0xfc]).buffer;
    const response = createMockResponse(binaryData);
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.BINARY);
    expect(result.payload).toEqual(binaryData);
  });

  it('should handle malformed JSON as TEXT if content-type is json', () => {
    const malformedJson = '{ "key": "value" ';
    const response = createMockResponse(textToArrayBuffer(malformedJson), {
      'content-type': CONTENT_TYPES.APPLICATION_JSON,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.TEXT);
    expect(result.payload).toBe(malformedJson);
  });

  it('should handle malformed JSON as TEXT if content-type is missing', () => {
    const malformedJson = '{ "key": "value" ';
    const response = createMockResponse(textToArrayBuffer(malformedJson));
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.TEXT);
    expect(result.payload).toBe(malformedJson);
  });

  it('should classify JSON with application/json header but primitive payload as TEXT', () => {
    const jsonPrimitive = '123';
    const response = createMockResponse(textToArrayBuffer(jsonPrimitive), {
      'content-type': CONTENT_TYPES.APPLICATION_JSON,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.TEXT);
    expect(result.payload).toBe(jsonPrimitive);
  });

  it('should classify JSON with application/json header but invalid UTF-8 body as TEXT with empty payload', () => {
    const invalidUtf8 = new Uint8Array([0xc3, 0x28]).buffer;
    const response = createMockResponse(invalidUtf8, {
      'content-type': CONTENT_TYPES.APPLICATION_JSON,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.TEXT);
    expect(result.payload).toBe('');
  });

  it('should classify plain text with text/plain header but invalid UTF-8 body as TEXT with empty payload', () => {
    const invalidUtf8 = new Uint8Array([0xc3, 0x28]).buffer;
    const response = createMockResponse(invalidUtf8, {
      'content-type': CONTENT_TYPES.TEXT_PLAIN,
    });
    const result = triageResponse(response);
    expect(result.superType).toBe(SUPER_TYPES.TEXT);
    expect(result.payload).toBe('');
  });
});
