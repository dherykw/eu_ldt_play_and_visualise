import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import {
  getDataFromDB,
  GetDataFromDBResult,
  getUrlDataSetup,
  getAPIAuthInfo,
  getDataFromAPI,
  GetDataFromAPIResult,
  getCsrfHandshake,
} from '../../../src/services/dataLayerData.service';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { SourceConfiguration } from '../../../src/models/sourceConfiguration.model';
import { SecurityConfiguration } from '../../../src/models/securityConfiguration.model';
import { SecurityType } from '../../../src/types/dataSource.types';
import { BaseAuthProvider } from '../../../src/providers/auth-base.provider';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

vi.mock('../../../src/providers/auth-base.provider', () => ({
  BaseAuthProvider: {
    getClientCredentialsToken: vi.fn(),
  },
}));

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
  it('should return the URL and merge headers when authHeaders are provided', () => {
    const sourceConfig = {
      url: 'http://example.com/api/data',
      headers: { 'x-static-header': 'static-value' },
    };
    const authHeaders = { Authorization: 'Bearer token123' };

    const result = getUrlDataSetup(sourceConfig, authHeaders);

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

    const result = getUrlDataSetup(sourceConfig);

    expect(result.url).toBe('http://another-example.com/api/data');
    expect(result.headers).toEqual({ 'x-static-header-2': 'static-value-2' });
  });

  it('should return the URL and an empty headers object if no headers are provided in sourceConfig or authHeaders', () => {
    const sourceConfig = {
      url: 'http://no-headers.com/api/data',
    };

    const result = getUrlDataSetup(sourceConfig);

    expect(result.url).toBe('http://no-headers.com/api/data');
    expect(result.headers).toEqual({});
  });

  it('should handle empty authHeaders gracefully', () => {
    const sourceConfig = {
      url: 'http://example.com/api/data',
      headers: { 'x-static-header': 'static-value' },
    };
    const authHeaders = {};

    const result = getUrlDataSetup(sourceConfig, authHeaders);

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

    const result = getUrlDataSetup(sourceConfig, authHeaders);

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
    const result = await getAPIAuthInfo(mockSecurityConfigOther, '');
    expect(result.headers).toEqual({ 'x-api-key': 'test-key' });
    expect(result.errors).toEqual([]);
  });

  it('should return empty headers and no errors for SecurityType.OTHER if no headers are provided', async () => {
    const configWithoutHeaders = { security_type_id: SecurityType.OTHER };
    const result = await getAPIAuthInfo(configWithoutHeaders, '');
    expect(result.headers).toEqual({});
    expect(result.errors).toEqual([]);
  });

  it('should set Cookie header and Bearer for SecurityType.EU_LDT_IDENTITY_MANAGEMENT', async () => {
    const now = Date.now();
    const mockAccessToken = `access_token-${now}`;
    const mockCookie = `id_token=id_token-${now}; access_token=${mockAccessToken}; refresh_token=refresh_token-${now}`;
    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt, mockCookie);

    expect(result.headers).toEqual({
      Cookie: `access_token=${mockAccessToken}`,
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(result.errors).toEqual([]);
  });

  it('should not set Cookie header and Bearer for SecurityType.EU_LDT_IDENTITY_MANAGEMENT when missing access_token', async () => {
    const now = Date.now();
    const mockCookie = `id_token=id_token-${now};`;
    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt, mockCookie);

    expect(result.headers).toEqual({});
    expect(result.errors).toEqual([]);
  });

  it('should return error for SecurityType.EU_LDT_IDENTITY_MANAGEMENT if cookieHeader is missing', async () => {
    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt, '');
    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      'Missing cookieHeader for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
  });

  it('should obtain token for SecurityType.EXTERNAL_OAUTH2', async () => {
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockResolvedValue(
      'external-token'
    );

    const result = await getAPIAuthInfo(mockSecurityConfigExternalOauth2, '');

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
    const result = await getAPIAuthInfo(configMissingAuthServer, '');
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

    const result = await getAPIAuthInfo(mockSecurityConfigExternalOauth2, '');

    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      `Failed to obtain token for EXTERNAL_OAUTH2: ${errorMessage}`
    );
  });

  it('should return error for unsupported security type', async () => {
    const unsupportedConfig = {
      security_type_id: 'UNSUPPORTED_TYPE' as SecurityType,
    };
    const result = await getAPIAuthInfo(unsupportedConfig, '');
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

    const url = 'http://test.com/api/data';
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

    const url = 'http://test.com/api/data';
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

    const url = 'http://test.com/api/data';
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

    const url = 'http://test.com/api/data';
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

    expect(result.body).toBeNull();
    expect(result.headers).toEqual({});
    expect(result.errors[0]).toContain(
      `Request to test.com timed out after ${timeout / 1000} seconds`
    );
  }, 6000);
});

describe('getCsrfHandshake', () => {
  const mockUcsUrl =
    'https://test.com/api/v1/experiment-executions/874e725b-236e-4159-888c-c7b41f68ed53';
  const expectUcsCsrfUrl = 'https://test.com/api/v1/csrf-token';
  const mockAccessToken = `mockAccessToken123${Date.now()}`;
  const mockCookieHeader = `some_cookie=some_value; access_token=${mockAccessToken}; another_cookie=another_value`;

  let mockGetDataFromAPI: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDataFromAPI = vi.fn();
  });

  it('should successfully return a CSRF token when access_token is present and API call succeeds', async () => {
    const mockCsrfToken = 'mockCsrfToken456';
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode(
        JSON.stringify({ csrfToken: mockCsrfToken })
      ).buffer,
      headers: { 'set-cookie': 'mockUcsCookie123' },
      errors: [],
    });

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBe(mockCsrfToken);
    expect(errors).toEqual([]);
  });

  it('should return an error if access_token is missing from cookieHeader', async () => {
    const cookieWithoutAccessToken = 'other_cookie=value';
    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      cookieWithoutAccessToken
    );

    expect(mockGetDataFromAPI).not.toHaveBeenCalled();
    expect(csrfToken).toBeNull();
    expect(errors).toContain(
      'Missing access_token in cookieHeader for CSRF handshake.'
    );
  });

  it('should return an error if getDataFromAPIImpl returns errors', async () => {
    const apiErrors = ['API call failed'];
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: null,
      headers: {},
      errors: apiErrors,
    });

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors).toEqual(apiErrors);
  });

  it('should return an error if CSRF token is not found in the API response body', async () => {
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode(
        JSON.stringify({ someOtherField: 'value' })
      ).buffer,
      headers: {},
      errors: [],
    });

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors).toContain(
      'Failed to extract CSRF token from handshake response.'
    );
  });

  it('should return an error if the API response body is not valid JSON', async () => {
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode('invalid json').buffer,
      headers: {},
      errors: [],
    });

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain(
      'An unexpected error occurred during CSRF handshake: SyntaxError: Unexpected token'
    );
  });

  it('should return an error for unexpected exceptions during the handshake process', async () => {
    const unexpectedError = new Error('Something went wrong');
    mockGetDataFromAPI.mockRejectedValueOnce(unexpectedError);

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors).toContain(
      `An unexpected error occurred during CSRF handshake: ${String(unexpectedError)}`
    );
  });
});
