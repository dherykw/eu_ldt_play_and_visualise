import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import {
  fetchDataLayerData,
  IGetAPIAuthInfo,
  IGetDataFromAPI,
  IGetDataFromDB,
} from '../../../src/services/dataLayerData.service';
import { SecurityType } from '../../../src/types/dataSource.types';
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
  const fixedTimestamp = new Date(2000, 1, 1, 1, 1, 1).getTime();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockGetDataFromDB.mockClear();
    mockGetAPIAuthInfo.mockClear();
    mockGetDataFromAPI.mockClear();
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
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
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
      { Authorization: `Bearer token-${fixedTimestamp}` }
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
      headers: { Authorization: `Bearer oauth2-token-${fixedTimestamp}` },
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
      { Authorization: `Bearer oauth2-token-${fixedTimestamp}` }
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
          headers: { 'x-source-header': 'source-value' },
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
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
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
        Authorization: `Bearer token-${fixedTimestamp}`,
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
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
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
      { Authorization: `Bearer token-${fixedTimestamp}` }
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
        JSON.stringify({ type: 'FeatureCollection', features: [] })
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
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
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
      { Authorization: `Bearer token-${fixedTimestamp}` }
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
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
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
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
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
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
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
});
