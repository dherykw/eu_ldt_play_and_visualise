// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import {
  fetchDataLayerData,
  IGetAPIAuthInfo,
  IGetDataFromAPI,
  IGetDataFromDB,
  ICsrfHandshake,
} from '../../../src/services/dataLayerData.service';
import { SecurityType, SourceType } from '../../../src/types/dataSource.types';
import { DataLayerDataType } from '../../../src/types/dataLayer.types';
import { SPECIFIC_TYPES } from '../../../src/utils/apiResponseAnalyzer/types';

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

vi.mock('../../../src/providers/auth-base.provider', () => ({
  BaseAuthProvider: {
    getClientCredentialsToken: vi.fn(),
  },
}));

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('fetchDataLayerData', () => {
  const mockGetDataFromDB: Mock<IGetDataFromDB> = vi.fn();
  const mockGetAPIAuthInfo: Mock<IGetAPIAuthInfo> = vi.fn();
  const mockGetDataFromAPI: Mock<IGetDataFromAPI> = vi.fn();
  const mockGetCsrfHandshake: Mock<ICsrfHandshake> = vi.fn();
  const fixedTimestamp = new Date(2000, 1, 1, 1, 1, 1).getTime();
  const mockAccessToken = Date.now();
  const mockCsrfToken = `mock-csrf-token-${Date.now()}`;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockGetDataFromDB.mockClear();
    mockGetAPIAuthInfo.mockClear();
    mockGetDataFromAPI.mockClear();
    mockGetCsrfHandshake.mockClear();
    mockGetCsrfHandshake.mockResolvedValue({
      csrfToken: mockCsrfToken,
      ucsCookie: 'mockUcsCookie',
      errors: [],
    });
  });

  it('should successfully fetch data layer data with all dependencies', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      datasource: {
        id: 'ds-id',
        name: 'Test DS',
        SourceConfiguration: { url: 'http://api.example.com/data' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { name: 'Feature1' },
              geometry: { type: 'Point', coordinates: [0, 0] },
            },
          ],
        })
      ).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      'test_cookie_string'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      { Authorization: `Bearer token-${mockAccessToken}` }
    );
    expect(result.data).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'Feature1' },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    });
    expect(result.properties).toEqual(['name']);
    expect(result.errors).toEqual([]);
  });

  it('should successfully fetch data layer data with SecurityType.OTHER and static headers', async () => {
    const dataLayerId = 'test-layer-id-other';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer Other',
      datasource: {
        id: 'ds-id-other',
        name: 'Test DS Other',
        SourceConfiguration: { url: 'http://api.example.com/other-data' },
        SecurityConfiguration: {
          security_type_id: SecurityType.OTHER,
          headers: { 'x-static-key': 'static-value' },
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { 'x-static-key': `static-value-${fixedTimestamp}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { name: 'FeatureOther' },
              geometry: { type: 'Point', coordinates: [0, 0] },
            },
          ],
        })
      ).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      '',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      ''
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      { 'x-static-key': `static-value-${fixedTimestamp}` }
    );
    expect(result.data).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'FeatureOther' },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    });
    expect(result.properties).toEqual(['name']);
    expect(result.errors).toEqual([]);
  });

  it('should successfully fetch data layer data with SecurityType.EXTERNAL_OAUTH2', async () => {
    const dataLayerId = 'test-layer-id-oauth2';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer OAuth2',
      datasource: {
        id: 'ds-id-oauth2',
        name: 'Test DS OAuth2',
        SourceConfiguration: { url: 'http://api.example.com/oauth2-data' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EXTERNAL_OAUTH2,
          auth_server: 'http://oauth.com',
          client_id: 'client',
          client_secret: 'secret',
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer oauth2-token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { name: 'FeatureOAuth2' },
              geometry: { type: 'Point', coordinates: [0, 0] },
            },
          ],
        })
      ).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      '',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      ''
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      { Authorization: `Bearer oauth2-token-${mockAccessToken}` }
    );
    expect(result.data).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'FeatureOAuth2' },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    });
    expect(result.properties).toEqual(['name']);
    expect(result.errors).toEqual([]);
  });

  it('should successfully fetch data layer data with SourceConfiguration having its own headers', async () => {
    const dataLayerId = 'test-layer-id-source-headers';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer Source Headers',
      datasource: {
        id: 'ds-id-source-headers',
        name: 'Test DS Source Headers',
        SourceConfiguration: {
          url: 'http://api.example.com/source-headers',
          headers: [{ key: 'x-source-header', value: 'source-value' }],
        },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { name: 'FeatureSource' },
              geometry: { type: 'Point', coordinates: [0, 0] },
            },
          ],
        })
      ).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      'test_cookie_string'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      {
        'x-source-header': 'source-value',
        Authorization: `Bearer token-${mockAccessToken}`,
      }
    );
    expect(result.data).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'FeatureSource' },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    });
    expect(result.properties).toEqual(['name']);
    expect(result.errors).toEqual([]);
  });

  it('should handle getDataFromAPI returning an empty array', async () => {
    const dataLayerId = 'test-layer-id-empty-array';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer Empty Array',
      datasource: {
        id: 'ds-id-empty-array',
        name: 'Test DS Empty Array',
        SourceConfiguration: { url: 'http://api.example.com/empty-array' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify([])).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      'test_cookie_string'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      { Authorization: `Bearer token-${mockAccessToken}` }
    );
    expect(result.data).toBeNull();
    expect(result.properties).toEqual([]);
    expect(result.errors).toEqual([
      `Unsupported geospatial format received: ${SPECIFIC_TYPES.GENERIC_JSON}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
    ]);
  });

  it('should return an error if getDataFromDB fails', async () => {
    const dataLayerId = 'test-layer-id';
    const dbError = new Error('DB connection failed');
    mockGetDataFromDB.mockResolvedValue({ dataLayer: null, error: dbError });

    const result = await fetchDataLayerData(
      dataLayerId,
      '',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).not.toHaveBeenCalled();
    expect(mockGetDataFromAPI).not.toHaveBeenCalled();
    expect(result.data).toEqual(null);
    expect(result.properties).toEqual([]);
    expect(result.errors).toEqual(['DB connection failed']);
  });

  it('should return an error if DataSource is missing', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      datasource: null, // Missing DataSource
    };
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      '',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).not.toHaveBeenCalled();
    expect(mockGetDataFromAPI).not.toHaveBeenCalled();
    expect(result.data).toEqual(null);
    expect(result.properties).toEqual([]);
    expect(result.errors).toEqual([
      `DataLayer with ID ${dataLayerId} has no associated DataSource.`,
    ]);
  });

  it('should collect errors from getAPIAuthInfo', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      datasource: {
        id: 'ds-id',
        name: 'Test DS',
        SourceConfiguration: { url: 'http://api.example.com/data' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    const mockFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'Feature1' },
          geometry: { type: 'Point', coordinates: [0, 1] },
        },
      ],
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: {},
      errors: ['Auth failed'],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({ ...mockFeatureCollection, features: [] })
      ).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      'test_cookie_string'
    );
    expect(result.data).toEqual(null);
    expect(result.properties).toEqual([]);
    expect(result.errors).toEqual(['Auth failed']);
  });

  it('should collect errors from getDataFromAPI', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      datasource: {
        id: 'ds-id',
        name: 'Test DS',
        SourceConfiguration: { url: 'http://api.example.com/data' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: null,
      headers: {},
      errors: ['API call failed'],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      'test_cookie_string'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      { Authorization: `Bearer token-${mockAccessToken}` }
    );
    expect(result.data).toEqual(null);
    expect(result.properties).toEqual([]);
    expect(result.errors).toEqual(['API call failed']);
  });

  it('should catch and report unexpected errors', async () => {
    const dataLayerIdUnexpected = 'test-layer-id-unexpected';
    const unexpectedError = new Error('Something went wrong');
    mockGetDataFromDB.mockRejectedValue(unexpectedError);

    const resultUnexpected = await fetchDataLayerData(
      dataLayerIdUnexpected,
      '',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(resultUnexpected.data).toEqual(null);
    expect(resultUnexpected.properties).toEqual([]);
    expect(resultUnexpected.errors).toEqual([
      `An unexpected error occurred in fetchDataLayerData: ${unexpectedError.message}`,
    ]);
  });

  it('should handle getDataFromAPI returning a JSON array of objects', async () => {
    const dataLayerIdJsonArray = 'test-layer-id-json-array';
    const mockDataLayer = {
      id: dataLayerIdJsonArray,
      name: 'Test DataLayer',
      datasource: {
        id: 'ds-id',
        name: 'Test DS',
        SourceConfiguration: { url: 'http://api.example.com/data' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };
    const mockJsonArray = [
      { id: 1, name: 'Item1' },
      { id: 2, name: 'Item2' },
    ];

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify(mockJsonArray)).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const resultJsonArray = await fetchDataLayerData(
      dataLayerIdJsonArray,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(resultJsonArray.data).toBeNull();
    expect(resultJsonArray.properties).toEqual([]);
    expect(resultJsonArray.errors).toEqual([
      `Unsupported geospatial format received: ${SPECIFIC_TYPES.ROW_ORIENTED_JSON}. Expected ${SPECIFIC_TYPES.GEO_JSON}, ${SPECIFIC_TYPES.FIWARE_NGSI_V2}, or ${SPECIFIC_TYPES.NGSI_LD}.`,
    ]);
  });

  it('should use "geo" as default type when no type is provided', async () => {
    const defaultDataLayerId = 'test-layer-id-default-type';
    const mockDataLayer = {
      id: defaultDataLayerId,
      name: 'Test DataLayer Default Type',
      datasource: {
        id: 'ds-id-default-type',
        name: 'Test DS Default Type',
        SourceConfiguration: { url: 'http://api.example.com/default-type' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { name: 'FeatureDefault' },
              geometry: { type: 'Point', coordinates: [0, 0] },
            },
          ],
        })
      ).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const defaultResult = await fetchDataLayerData(
      defaultDataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      }
      // No type argument provided, should default to 'geo'
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(defaultDataLayerId);
    expect(defaultResult.data).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'FeatureDefault' },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    });
    expect(defaultResult.properties).toEqual(['name']);
    expect(defaultResult.errors).toEqual([]);
  });

  it('should use "base" when type is explicitly provided as "base"', async () => {
    const baseDataLayerId = 'test-layer-id-base-type';
    const mockDataLayer = {
      id: baseDataLayerId,
      name: 'Test DataLayer Base Type',
      datasource: {
        id: 'ds-id-base-type',
        name: 'Test DS Base Type',
        SourceConfiguration: { url: 'http://api.example.com/base-type' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({
          version: 8,
          sources: {},
          layers: [],
        })
      ).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    const baseResult = await fetchDataLayerData(
      baseDataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.BASE
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(baseDataLayerId);
    expect(baseResult.data).toEqual({
      version: 8,
      sources: {},
      layers: [],
    });
    expect(baseResult.properties).toEqual([]);
    expect(baseResult.errors).toEqual([]);
  });

  it('should successfully fetch data layer data with EU_LDT_USE_CASES_SCENARIOS and successful CSRF handshake', async () => {
    const dataLayerId = 'test-layer-id-ucs-csrf-success';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer UCS CSRF Success',
      datasource: {
        id: 'ds-id-ucs-csrf-success',
        name: 'Test DS UCS CSRF Success',
        SourceConfiguration: {
          url: 'https://test.com/api/v1/experiment-executions/874e725b-236e-4159-888c-c7b41f68ed53',
          source_type_id: SourceType.EU_LDT_USE_CASES_SCENARIOS,
        },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });

    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode(
        JSON.stringify({ message: 'CSRF token granted' })
      ).buffer,
      headers: { 'x-csrf-token': mockCsrfToken },
      errors: [],
    });

    const testUCSData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'FeatureUCS' },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    };

    const testUCSBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [
          {
            name: 'predictions',
            datatype: 'BYTES',
            shape: [1],
            data: [JSON.stringify(testUCSData)],
            parameters: {
              content_type: 'application/geo+json; charset=utf-8',
            },
          },
        ],
      },
    };

    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode(JSON.stringify(testUCSBody)).buffer,
      headers: { 'content-type': 'application/json' },
      errors: [],
    });

    mockGetCsrfHandshake.mockImplementation(
      // eslint-disable-next-line no-unused-vars
      async (url, getDataFromAPIFn, cookieHeader) => {
        const response = await getDataFromAPIFn(url, {});
        const token = response.headers['x-csrf-token'];
        return {
          csrfToken: token || null,
          ucsCookie: 'mockUcsCookie',
          errors: [],
        };
      }
    );

    const result = await fetchDataLayerData(
      dataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetCsrfHandshake).toHaveBeenCalled();
    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(2);

    expect(mockGetDataFromAPI).toHaveBeenNthCalledWith(
      2,
      mockDataLayer.datasource.SourceConfiguration.url,
      {
        Authorization: `Bearer token-${mockAccessToken}`,
        Cookie: 'mockUcsCookie',
        'X-CSRF-Token': mockCsrfToken,
      }
    );

    expect(result.data).toEqual(testUCSData);
    expect(result.properties).toEqual(['name']);
    expect(result.errors).toEqual([]);
  });

  it('should return an error if CSRF handshake fails for EU_LDT_USE_CASES_SCENARIOS', async () => {
    const dataLayerId = 'test-layer-id-ucs-csrf-fail';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer UCS CSRF Fail',
      datasource: {
        id: 'ds-id-ucs-csrf-fail',
        name: 'Test DS UCS CSRF Fail',
        SourceConfiguration: {
          url: 'http://api.example.com/ucs-data-fail',
          source_type_id: SourceType.EU_LDT_USE_CASES_SCENARIOS,
        },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${mockAccessToken}` },
      errors: [],
    });
    mockGetCsrfHandshake.mockResolvedValue({
      csrfToken: null,
      ucsCookie: null,
      errors: ['CSRF handshake failed'],
    });

    const result = await fetchDataLayerData(
      dataLayerId,
      'test_cookie_string',
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      },
      DataLayerDataType.GEO
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.datasource.SecurityConfiguration,
      'test_cookie_string'
    );
    expect(mockGetCsrfHandshake).toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      mockGetDataFromAPI,
      'test_cookie_string'
    );
    expect(mockGetDataFromAPI).not.toHaveBeenCalledWith(
      mockDataLayer.datasource.SourceConfiguration.url,
      expect.any(Object)
    ); // Should not call getDataFromAPI if CSRF fails
    expect(result.data).toBeNull();
    expect(result.properties).toEqual([]);
    expect(result.errors).toEqual([
      'CSRF handshake failed',
      'CSRF token or Cookie are null after handshake',
    ]);
  });
});
