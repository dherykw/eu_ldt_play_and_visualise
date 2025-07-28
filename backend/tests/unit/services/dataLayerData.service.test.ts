import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import {
  getDataFromDB,
  GetDataFromDBResult,
  getUrlData,
  getAPIAuthInfo,
  getDataFromAPI,
  GetDataFromAPIResult,
  getDataResponse,
} from '../../../src/services/dataLayerData.service';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { SourceConfiguration } from '../../../src/models/sourceConfiguration.model';
import { SecurityConfiguration } from '../../../src/models/securityConfiguration.model';
import { SecurityType } from '../../../src/types/dataSource.types';
import { BaseAuthProvider } from '../../../src/providers/auth-base.provider';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

// Mock BaseAuthProvider
vi.mock('../../../src/providers/auth-base.provider', () => ({
  BaseAuthProvider: {
    getClientCredentialsToken: vi.fn(),
  },
}));

// Mock Sequelize models
vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    findByPk: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {},
}));

vi.mock('../../../src/models/sourceConfiguration.model', () => ({
  SourceConfiguration: {},
}));

vi.mock('../../../src/models/securityConfiguration.model', () => ({
  SecurityConfiguration: {},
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
        url: 'http://example.com/data',
      },
      SecurityConfiguration: {
        type: 'OTHER',
        headers: { 'x-api-key': '123' },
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
          as: 'DataSource',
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

describe('getUrlData', () => {
  it('should return the URL and merge headers when authHeaders are provided', () => {
    const sourceConfig = {
      url: 'http://example.com/api/data',
      headers: { 'x-static-header': 'static-value' },
    };
    const authHeaders = { Authorization: 'Bearer token123' };

    const result = getUrlData(sourceConfig, authHeaders);

    expect(result.url).toBe('http://example.com/api/data');
    expect(result.headers).toEqual({
      'x-static-header': 'static-value',
      Authorization: 'Bearer token123',
    });
  });

  it('should return the URL and only sourceConfig headers when authHeaders are not provided', () => {
    const sourceConfig = {
      url: 'http://another-example.com/api/data',
      headers: { 'x-static-header-2': 'static-value-2' },
    };

    const result = getUrlData(sourceConfig);

    expect(result.url).toBe('http://another-example.com/api/data');
    expect(result.headers).toEqual({ 'x-static-header-2': 'static-value-2' });
  });

  it('should return the URL and an empty headers object if no headers are provided in sourceConfig or authHeaders', () => {
    const sourceConfig = {
      url: 'http://no-headers.com/api/data',
    };

    const result = getUrlData(sourceConfig);

    expect(result.url).toBe('http://no-headers.com/api/data');
    expect(result.headers).toEqual({});
  });

  it('should handle empty authHeaders gracefully', () => {
    const sourceConfig = {
      url: 'http://example.com/api/data',
      headers: { 'x-static-header': 'static-value' },
    };
    const authHeaders = {};

    const result = getUrlData(sourceConfig, authHeaders);

    expect(result.url).toBe('http://example.com/api/data');
    expect(result.headers).toEqual({ 'x-static-header': 'static-value' });
  });

  it('should prioritize authHeaders in case of key collision', () => {
    const now = Date.now();
    const sourceConfig = {
      url: 'http://example.com/api/data',
      headers: {
        Authorization: `Bearer old-token-${now}`,
        'x-custom': 'static',
      },
    };
    const authHeaders = {
      Authorization: `Bearer new-token-${now}`,
      'x-new': 'dynamic',
    };

    const result = getUrlData(sourceConfig, authHeaders);

    expect(result.url).toBe('http://example.com/api/data');
    expect(result.headers).toEqual({
      Authorization: `Bearer new-token-${now}`,
      'x-custom': 'static',
      'x-new': 'dynamic',
    });
  });
});

describe('getAPIAuthInfo', () => {
  const mockSecurityConfigOther = {
    security_type_id: SecurityType.OTHER,
    headers: { 'x-api-key': 'test-key' },
  };

  const mockSecurityConfigEuLdt = {
    security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
    auth_server: 'http://eu-ldt-auth.com',
    client_id: 'eu-ldt-client',
    client_secret: 'eu-ldt-secret',
  };

  const mockSecurityConfigExternalOauth2 = {
    security_type_id: SecurityType.EXTERNAL_OAUTH2,
    auth_server: 'http://external-oauth.com',
    client_id: 'external-client',
    client_secret: 'external-secret',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OAUTH2_BASE_URL = 'http://eu-ldt-auth.com';
    process.env.OAUTH2_CLIENT_ID = 'eu-ldt-client';
    process.env.OAUTH2_CLIENT_SECRET = 'eu-ldt-secret';
  });

  it('should return provided headers for SecurityType.OTHER', async () => {
    const result = await getAPIAuthInfo(mockSecurityConfigOther);
    expect(result.headers).toEqual({ 'x-api-key': 'test-key' });
    expect(result.errors).toEqual([]);
  });

  it('should return empty headers and no errors for SecurityType.OTHER if no headers are provided', async () => {
    const configWithoutHeaders = { security_type_id: SecurityType.OTHER };
    const result = await getAPIAuthInfo(configWithoutHeaders);
    expect(result.headers).toEqual({});
    expect(result.errors).toEqual([]);
  });

  it('should obtain token for SecurityType.EU_LDT_IDENTITY_MANAGEMENT', async () => {
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockResolvedValue(
      'eu-ldt-token'
    );

    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt);

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalledWith(
      'http://eu-ldt-auth.com',
      'eu-ldt-client',
      'eu-ldt-secret'
    );
    expect(result.headers).toEqual({ Authorization: 'Bearer eu-ldt-token' });
    expect(result.errors).toEqual([]);
  });

  it('should return error for SecurityType.EU_LDT_IDENTITY_MANAGEMENT if environment variables are missing', async () => {
    delete process.env.OAUTH2_BASE_URL;
    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt);
    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      'Missing environment variables for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
  });

  it('should return error for SecurityType.EU_LDT_IDENTITY_MANAGEMENT if token retrieval fails', async () => {
    const errorMessage = 'Auth server unreachable';
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockRejectedValue(
      new Error(errorMessage)
    );

    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt);

    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      `Failed to obtain token for EU_LDT_IDENTITY_MANAGEMENT: ${errorMessage}`
    );
  });

  it('should obtain token for SecurityType.EXTERNAL_OAUTH2', async () => {
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockResolvedValue(
      'external-token'
    );

    const result = await getAPIAuthInfo(mockSecurityConfigExternalOauth2);

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalledWith(
      'http://external-oauth.com',
      'external-client',
      'external-secret'
    );
    expect(result.headers).toEqual({ Authorization: 'Bearer external-token' });
    expect(result.errors).toEqual([]);
  });

  it('should return error for SecurityType.EXTERNAL_OAUTH2 if authServer, clientId, or clientSecret are missing', async () => {
    const configMissingAuthServer = {
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      client_id: 'external-client',
      client_secret: 'external-secret',
    };
    const result = await getAPIAuthInfo(configMissingAuthServer);
    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      'Missing authServer, clientId, or clientSecret for EXTERNAL_OAUTH2 authentication.'
    );
  });

  it('should return error for SecurityType.EXTERNAL_OAUTH2 if token retrieval fails', async () => {
    const errorMessage = 'External OAuth server error';
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockRejectedValue(
      new Error(errorMessage)
    );

    const result = await getAPIAuthInfo(mockSecurityConfigExternalOauth2);

    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      `Failed to obtain token for EXTERNAL_OAUTH2: ${errorMessage}`
    );
  });

  it('should return error for unsupported security type', async () => {
    const unsupportedConfig = {
      security_type_id: 'UNSUPPORTED_TYPE' as SecurityType,
    };
    const result = await getAPIAuthInfo(unsupportedConfig);
    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      'Unsupported security type: UNSUPPORTED_TYPE'
    );
  });
});

describe('getDataFromAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should successfully fetch data and return parsed JSON', async () => {
    const mockData = { message: 'Success', data: [{ id: 1 }] };
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: () => Promise.resolve(mockData),
    });

    const url = 'http://test.com/api/data';
    const headers = { 'Content-Type': 'application/json' };
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(mockFetch).toHaveBeenCalledWith(url, {
      method: 'GET',
      headers,
      signal: expect.any(AbortSignal),
    });
    expect(result.data).toEqual(mockData);
    expect(result.errors).toEqual([]);
  });

  it('should return an error for network failures', async () => {
    const errorMessage = 'Failed to fetch';
    mockFetch.mockRejectedValueOnce(new TypeError(errorMessage));

    const url = 'http://test.com/api/data';
    const headers = {};
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(result.data).toBeNull();
    expect(result.errors[0]).toMatch(/Failed to fetch/);
  });

  it('should return an error for HTTP 404 Not Found', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    });

    const url = 'http://test.com/api/data';
    const headers = {};
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(result.data).toBeNull();
    expect(result.errors).toContain('HTTP error! Status: 404 - Not Found');
  });

  it('should return an error for HTTP 500 Internal Server Error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    });

    const url = 'http://test.com/api/data';
    const headers = {};
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(result.data).toBeNull();
    expect(result.errors).toContain(
      'HTTP error! Status: 500 - Internal Server Error'
    );
  });

  it('should return an error for malformed JSON response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: () => Promise.reject(new Error('invalid json')),
    });

    const url = 'http://test.com/api/data';
    const headers = {};
    const result: GetDataFromAPIResult = await getDataFromAPI(url, headers);

    expect(result.data).toBeNull();
    expect(result.errors).toContain('Malformed JSON response: invalid json');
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

          if (options && options.signal) {
            options.signal.addEventListener('abort', () => {
              clearTimeout(timeoutId);
              reject(
                new DOMException('The user aborted a request.', 'AbortError')
              );
            });
          }
        })
    );

    const url = 'http://test.com/api/data';
    const headers = {};
    const timeout = 10; // 10ms timeout for testing

    const result: GetDataFromAPIResult = await getDataFromAPI(
      url,
      headers,
      timeout
    );

    expect(result.data).toBeNull();
    expect(result.errors[0]).toMatch(
      `Request timed out after ${timeout / 1000} seconds`
    );
  }, 6000); // Increase timeout for this specific test to 6 seconds
});

describe('getDataResponse', () => {
  it('should correctly parse a valid GeoJSON FeatureCollection', () => {
    const geoJsonInput = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'Feature A', value: 10 },
          geometry: { type: 'Point', coordinates: [10, 20] },
          id: 'feature-a-id',
        },
        {
          type: 'Feature',
          properties: { name: 'Feature B', category: 'test' },
          geometry: { type: 'Point', coordinates: [30, 40] },
          id: 'feature-b-id',
        },
      ],
    };

    const result = getDataResponse(geoJsonInput);

    expect(result.data).toEqual(geoJsonInput);
    expect(result.features).toEqual(['Feature A', 'Feature B']);
    expect(result.errors).toEqual([]);
  });

  it('should handle GeoJSON features with missing properties gracefully', () => {
    const geoJsonInput = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'Feature C' },
          geometry: { type: 'Point', coordinates: [10, 20] },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [30, 40] },
          id: 'feature-d-id',
        }, // Missing properties
        { type: 'Feature', properties: null, geometry: {} }, // Malformed properties
      ],
    };

    const result = getDataResponse(geoJsonInput);

    expect(result.data).toEqual(geoJsonInput);
    expect(result.features).toEqual(['Feature C', 'feature-d-id']);
    expect(result.errors).toEqual([
      'Malformed GeoJSON feature (missing or invalid properties) at index 1.',
      'Malformed GeoJSON feature (missing or invalid properties) at index 2.',
      'Could not extract name from GeoJSON feature at index 2.',
    ]);
  });

  it('should correctly parse a valid JSON array of objects (non-GeoJSON)', () => {
    const jsonArrayInput = [
      { id: 1, name: 'Item 1' },
      { id: 2, description: 'Description 2' },
    ];

    const result = getDataResponse(jsonArrayInput);

    expect(result.data).toEqual(jsonArrayInput);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it('should return empty arrays and an error for unrecognized input format (string)', () => {
    const stringInput = 'this is a string';
    const result = getDataResponse(stringInput);
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual(['Unrecognized or invalid input format.']);
  });

  it('should return empty arrays and an error for unrecognized input format (number)', () => {
    const numberInput = 12345;
    const result = getDataResponse(numberInput);
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual(['Unrecognized or invalid input format.']);
  });

  it('should return empty arrays and an error for unrecognized input format (malformed JSON object)', () => {
    const malformedObjectInput = {
      key: 'value',
      anotherKey: 123,
      // Missing 'type' and 'features' for GeoJSON, not an array of objects
    };
    const result = getDataResponse(malformedObjectInput);
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual(['Unrecognized or invalid input format.']);
  });

  it('should return empty arrays for null input', () => {
    const nullInput = null;
    const result = getDataResponse(nullInput);
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it('should return empty arrays for undefined input', () => {
    const undefinedInput = undefined;
    const result = getDataResponse(undefinedInput);
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it('should return empty arrays for an empty GeoJSON FeatureCollection', () => {
    const emptyGeoJson = { type: 'FeatureCollection', features: [] };
    const result = getDataResponse(emptyGeoJson);
    expect(result.data).toEqual(emptyGeoJson);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it('should return empty arrays for an empty JSON array', () => {
    const emptyJsonArray: any[] = [];
    const result = getDataResponse(emptyJsonArray);
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([]);
  });
});
