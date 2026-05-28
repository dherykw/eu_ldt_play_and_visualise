// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import {
  getDataFromDB,
  getUrlDataSetup,
  getDataFromAPI,
} from '../../../src/services/dataLayerData.service';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { SourceConfiguration } from '../../../src/models/sourceConfiguration.model';
import { SecurityConfiguration } from '../../../src/models/securityConfiguration.model';
import {
  GetDataFromAPIResult,
  GetDataFromDBResult,
} from '../../../src/utils/dataLayerData/interfaces';

const MOCK_BEARER_TOKEN = 'Bearer token123';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    findByPk: vi.fn(),
  },
}));

describe('getDataFromDB', () => {
  const mockDataLayerId = 'test-data-layer-id';
  const mockDataLayer = {
    id: mockDataLayerId,
    name: 'Test DataLayer',
    DataSource: {
      id: 'test-data-source-id',
      name: 'Test DataSource',
      SourceConfiguration: {
        type: 'EU_LDT_DATA_PLATFORM',
        url: 'https://example.com/data',
      },
      SecurityConfiguration: {
        type: 'OTHER',
        headers: [{ key: 'x-api-key', value: '123' }],
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should successfully retrieve data layer with configurations', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(mockDataLayer);

    const result: GetDataFromDBResult = await getDataFromDB(mockDataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId, {
      include: [
        {
          model: DataSource,
          as: 'datasource',
          include: [
            {
              model: SourceConfiguration,
              as: 'SourceConfiguration',
            },
            {
              model: SecurityConfiguration,
              as: 'SecurityConfiguration',
            },
          ],
        },
      ],
    });
    expect(result.dataLayer).toEqual(mockDataLayer);
    expect(result.error).toBeNull();
  });

  it('should return an error if dataLayerId is not found', async () => {
    (DataLayer.findByPk as Mock).mockResolvedValue(null);

    const result: GetDataFromDBResult = await getDataFromDB('non-existent-id');

    expect(result.dataLayer).toBeNull();
    expect(result.error).toBeInstanceOf(Error);
    expect(result.error?.message).toBe(
      'DataLayer with ID non-existent-id not found.'
    );
  });

  it('should return an error on database connection issues', async () => {
    const dbError = new Error('Database connection failed');
    (DataLayer.findByPk as Mock).mockRejectedValue(dbError);

    const result: GetDataFromDBResult = await getDataFromDB(mockDataLayerId);

    expect(result.dataLayer).toBeNull();
    expect(result.error).toBeInstanceOf(Error);
    expect(result.error?.message).toBe(
      `Failed to retrieve data layer from database: ${dbError.message}`
    );
  });
});

describe('getUrlDataSetup', () => {
  it('should return the URL and merge headers when source headers are provided', () => {
    const sourceConfig = {
      url: 'https://example.com/api/data',
      headers: [{ key: 'x-static-header', value: 'static-value' }],
    };
    const authHeaders = { Authorization: MOCK_BEARER_TOKEN };

    const result = getUrlDataSetup(sourceConfig, authHeaders);

    expect(result.url).toBe(sourceConfig.url);
    expect(result.headers).toEqual({
      'x-static-header': 'static-value',
      Authorization: MOCK_BEARER_TOKEN,
    });
  });

  it('should return the URL and empty headers when no source headers or auth headers are provided', () => {
    const sourceConfig = {
      url: 'https://example.com/api/data',
      headers: [],
    };
    const authHeaders = {};

    const result = getUrlDataSetup(sourceConfig, authHeaders);

    expect(result.url).toBe(sourceConfig.url);
    expect(result.headers).toEqual({});
  });

  it('should return the URL and only auth headers when no source headers are provided', () => {
    const sourceConfig = {
      url: 'https://example.com/api/data',
      headers: [],
    };
    const authHeaders = { Authorization: MOCK_BEARER_TOKEN };

    const result = getUrlDataSetup(sourceConfig, authHeaders);

    expect(result.url).toBe(sourceConfig.url);
    expect(result.headers).toEqual({
      Authorization: MOCK_BEARER_TOKEN,
    });
  });

  it('should return the URL and only source headers when no auth headers are provided', () => {
    const sourceConfig = {
      url: 'https://example.com/api/data',
      headers: [{ key: 'x-static-header', value: 'static-value' }],
    };
    const authHeaders = {};

    const result = getUrlDataSetup(sourceConfig, authHeaders);

    expect(result.url).toBe(sourceConfig.url);
    expect(result.headers).toEqual({
      'x-static-header': 'static-value',
    });
  });

  it('should append bid to URL when bid is provided', () => {
    const baseUrl = 'https://ucs-test.com/api/v1/experiment-batches/4f8365f6-f7ec-405b-ad82-f24ed28eed4b';
    const bid = 'b3f8d912-4c5e-4a1b-9876-1234567890ab';
    const expectedUrl = `${baseUrl}/${bid}`;

    const sourceConfig = {
      url: baseUrl,
      headers: [{ key: 'x-static-header', value: 'static-value' }],
    };
    const authHeaders = { Authorization: MOCK_BEARER_TOKEN };

    const result = getUrlDataSetup(sourceConfig, authHeaders, bid);

    expect(result.url).toBe(expectedUrl);
    expect(result.headers).toEqual({
      'x-static-header': 'static-value',
      Authorization: MOCK_BEARER_TOKEN,
    });
  });
});

describe('getDataFromAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should successfully fetch data and return ArrayBuffer and headers', async () => {
    const mockArrayBuffer = new ArrayBuffer(8);
    const mockHeaders = new Headers();
    mockHeaders.append('Content-Type', 'application/json');
    mockHeaders.append('X-Custom-Header', 'custom-value');

    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      arrayBuffer: () => Promise.resolve(mockArrayBuffer),
      headers: mockHeaders,
    });

    const url = 'https://test.com/api/data';
    const headers = { 'Content-Type': 'application/json' };
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(mockFetch).toHaveBeenCalledWith(url, {
      method: 'GET',
      headers,
      signal: expect.any(AbortSignal),
    });
    expect(result.body).toEqual(mockArrayBuffer);
    expect(result.headers).toEqual({
      'content-type': 'application/json',
      'x-custom-header': 'custom-value',
    });
    expect(result.errors).toEqual([]);
  });

  it('should return an error for network failures', async () => {
    const errorMessage = 'Failed to fetch';
    mockFetch.mockRejectedValueOnce(new TypeError(errorMessage));

    const url = 'https://test.com/api/data';
    const headers = {};
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(result.body).toBeNull();
    expect(result.headers).toEqual({});
    expect(result.errors[0]).toBe(
      'An error occurred during API call to test.com: Failed to fetch'
    );
  });

  it('should return an error for HTTP 404 Not Found', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
      headers: new Headers(),
    });

    const url = 'https://test.com/api/data';
    const headers = {};
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(result.body).toBeNull();
    expect(result.headers).toEqual({});
    expect(result.errors[0]).toContain(
      'HTTP error from test.com. Status: 404 - Not Found'
    );
  });

  it('should return an error for HTTP 500 Internal Server Error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
      headers: new Headers(),
    });

    const url = 'https://test.com/api/data';
    const headers = {};
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(result.body).toBeNull();
    expect(result.headers).toEqual({});
    expect(result.errors[0]).toContain(
      'HTTP error from test.com. Status: 500 - Internal Server Error'
    );
  });

  it('should handle request timeout', async () => {
    // Mock fetch to simulate a very long response that will trigger the timeout
    mockFetch.mockImplementationOnce(
      (url, options) =>
        new Promise((resolve, reject) => {
          const timeoutId = setTimeout(() => {
            reject(
              new DOMException('The user aborted a request.', 'AbortError')
            );
          }, 50); // Simulate a timeout after 50ms, well within the test's 6000ms timeout

          if (options?.signal) {
            options.signal.addEventListener('abort', () => {
              clearTimeout(timeoutId);
              reject(
                new DOMException('The user aborted a request.', 'AbortError')
              );
            });
          }
        })
    );

    const url = 'https://test.com/api/data';
    const headers = {};
    const timeout = 10; // 10ms timeout for testing

    const result: GetDataFromAPIResult = await getDataFromAPI(
      url,
      headers,
      timeout
    );

    expect(result.body).toBeNull();
    expect(result.headers).toEqual({});
    expect(result.errors[0]).toContain(
      `Request to test.com timed out after ${timeout / 1000} seconds`
    );
  }, 6000);
});
