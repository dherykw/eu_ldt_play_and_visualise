// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi } from 'vitest';
import { postDataToAPI } from '../../../src/services/marketplaceApi.service';

describe('postDataToAPI', () => {
  const testUrl = 'https://api.example.com/endpoint';
  const testHeaders = { Authorization: 'Bearer token' };
  const testBody = { key: 'value' };

  it('should successfully post JSON data and return body, headers, and empty errors', async () => {
    const mockResponseData = { id: 'test-123', status: 'success' };
    const mockHeaders = { 'content-type': 'application/json', 'x-request-id': 'abc-123' };
    
    const mockResponse = {
      ok: true,
      arrayBuffer: vi.fn().mockResolvedValue(new TextEncoder().encode(JSON.stringify(mockResponseData)).buffer),
      headers: new Map(Object.entries(mockHeaders)),
    };

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse);

    const result = await postDataToAPI(testUrl, testHeaders, testBody);

    expect(result.body).not.toBeNull();
    expect(result.headers).toStrictEqual(mockHeaders);
    expect(result.errors).toStrictEqual([]);
  });

  it('should handle FormData without adding Content-Type header', async () => {
    const mockResponseData = { id: 'upload-123', status: 'uploaded' };
    const mockHeaders = { 'content-type': 'multipart/form-data' };
    
    const mockResponse = {
      ok: true,
      arrayBuffer: vi.fn().mockResolvedValue(new TextEncoder().encode(JSON.stringify(mockResponseData)).buffer),
      headers: new Map(Object.entries(mockHeaders)),
    };

    const mockFetch = vi.fn().mockResolvedValue(mockResponse);
    globalThis.fetch = mockFetch;

    const formData = new FormData();
    formData.append('file', 'test-content');

    const result = await postDataToAPI(testUrl, testHeaders, formData);

    expect(result.body).not.toBeNull();
    expect(result.errors).toStrictEqual([]);
    expect(mockFetch).toHaveBeenCalledWith(
      testUrl,
      expect.objectContaining({
        method: 'POST',
        headers: testHeaders,
        body: formData,
      })
    );
  });

  it('should return null body and error when response is not ok', async () => {
    const mockResponse = {
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      arrayBuffer: vi.fn(),
      headers: new Map(),
    };

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse);

    const result = await postDataToAPI(testUrl, testHeaders, testBody);

    expect(result.body).toBeNull();
    expect(result.headers).toStrictEqual({});
    expect(result.statusCode).toBe(400);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('HTTP error from api.example.com');
    expect(result.errors[0]).toContain('Status: 400 - Bad Request');
  });

  it('should handle fetch errors and format error message', async () => {
    const networkError = new Error('Network connection failed');
    networkError.name = 'TypeError';

    globalThis.fetch = vi.fn().mockRejectedValue(networkError);

    const result = await postDataToAPI(testUrl, testHeaders, testBody);

    expect(result.body).toBeNull();
    expect(result.headers).toStrictEqual({});
    expect(result.statusCode).toBeNull();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('An error occurred during API call to api.example.com');
    expect(result.errors[0]).toContain('Network connection failed');
  });

  it('should handle timeout errors with specific message', async () => {
    const timeoutError = new Error('The operation was aborted');
    timeoutError.name = 'AbortError';

    globalThis.fetch = vi.fn().mockRejectedValue(timeoutError);

    const result = await postDataToAPI(testUrl, testHeaders, testBody, 5000);

    expect(result.body).toBeNull();
    expect(result.headers).toStrictEqual({});
    expect(result.statusCode).toBeNull();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toBe('Request to api.example.com timed out after 5 seconds');
  });
});
