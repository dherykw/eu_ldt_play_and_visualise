import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import {
  fetchDataLayerData,
  IGetAPIAuthInfo,
  IGetDataFromAPI,
  IGetDataFromDB,
} from '../../../src/services/dataLayerData.service';
import { SecurityType } from '../../../src/types/dataSource.types';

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
  let mockGetDataFromDB: Mock<IGetDataFromDB>;
  let mockGetAPIAuthInfo: Mock<IGetAPIAuthInfo>;
  let mockGetDataFromAPI: Mock<IGetDataFromAPI>;
  const fixedTimestamp = new Date(2000, 1, 1, 1, 1, 1).getTime();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockGetDataFromDB = vi.fn();
    mockGetAPIAuthInfo = vi.fn();
    mockGetDataFromAPI = vi.fn();
  });

  it('should successfully fetch data layer data with all dependencies', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      DataSource: {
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
      data: {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'Feature1' } }],
      },
      errors: [],
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SecurityConfiguration
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SourceConfiguration.url,
      { Authorization: `Bearer token-${fixedTimestamp}` }
    );
    expect(result.data).toEqual([
      {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'Feature1' } }],
      },
    ]);
    expect(result.features).toEqual(['Feature1']);
    expect(result.errors).toEqual([]);
  });

  it('should successfully fetch data layer data with SecurityType.OTHER and static headers', async () => {
    const dataLayerId = 'test-layer-id-other';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer Other',
      DataSource: {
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
      data: {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'FeatureOther' } }],
      },
      errors: [],
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SecurityConfiguration
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SourceConfiguration.url,
      { 'x-static-key': `static-value-${fixedTimestamp}` }
    );
    expect(result.data).toEqual([
      {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'FeatureOther' } }],
      },
    ]);
    expect(result.features).toEqual(['FeatureOther']);
    expect(result.errors).toEqual([]);
  });

  it('should successfully fetch data layer data with SecurityType.EXTERNAL_OAUTH2', async () => {
    const dataLayerId = 'test-layer-id-oauth2';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer OAuth2',
      DataSource: {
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
      data: {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'FeatureOAuth2' } }],
      },
      errors: [],
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SecurityConfiguration
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SourceConfiguration.url,
      { Authorization: `Bearer oauth2-token-${fixedTimestamp}` }
    );
    expect(result.data).toEqual([
      {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'FeatureOAuth2' } }],
      },
    ]);
    expect(result.features).toEqual(['FeatureOAuth2']);
    expect(result.errors).toEqual([]);
  });

  it('should successfully fetch data layer data with SourceConfiguration having its own headers', async () => {
    const dataLayerId = 'test-layer-id-source-headers';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer Source Headers',
      DataSource: {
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
      data: {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'FeatureSource' } }],
      },
      errors: [],
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SecurityConfiguration
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SourceConfiguration.url,
      {
        'x-source-header': 'source-value',
        Authorization: `Bearer token-${fixedTimestamp}`,
      }
    );
    expect(result.data).toEqual([
      {
        type: 'FeatureCollection',
        features: [{ properties: { name: 'FeatureSource' } }],
      },
    ]);
    expect(result.features).toEqual(['FeatureSource']);
    expect(result.errors).toEqual([]);
  });

  it('should handle getDataFromAPI returning an empty array', async () => {
    const dataLayerId = 'test-layer-id-empty-array';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer Empty Array',
      DataSource: {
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
    mockGetDataFromAPI.mockResolvedValue({ data: [], errors: [] });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SecurityConfiguration
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SourceConfiguration.url,
      { Authorization: `Bearer token-${fixedTimestamp}` }
    );
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it('should return an error if getDataFromDB fails', async () => {
    const dataLayerId = 'test-layer-id';
    const dbError = new Error('DB connection failed');
    mockGetDataFromDB.mockResolvedValue({ dataLayer: null, error: dbError });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).not.toHaveBeenCalled();
    expect(mockGetDataFromAPI).not.toHaveBeenCalled();
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual(['DB connection failed']);
  });

  it('should return an error if DataSource is missing', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      DataSource: null, // Missing DataSource
    };
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).not.toHaveBeenCalled();
    expect(mockGetDataFromAPI).not.toHaveBeenCalled();
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([
      `DataLayer with ID ${dataLayerId} has no associated DataSource.`,
    ]);
  });

  it('should collect errors from getAPIAuthInfo', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      DataSource: {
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
      data: { type: 'FeatureCollection', features: [] },
      errors: [],
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SecurityConfiguration
    );
    expect(result.data).toEqual([{ features: [], type: 'FeatureCollection' }]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual(['Auth failed']);
  });

  it('should collect errors from getDataFromAPI', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      DataSource: {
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
      data: null,
      errors: ['API call failed'],
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(dataLayerId);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SecurityConfiguration
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayer.DataSource.SourceConfiguration.url,
      { Authorization: `Bearer token-${fixedTimestamp}` }
    );
    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual(['API call failed']);
  });

  it('should catch and report unexpected errors', async () => {
    const dataLayerId = 'test-layer-id';
    const unexpectedError = new Error('Something went wrong');
    mockGetDataFromDB.mockRejectedValue(unexpectedError); // Simulate an unexpected error

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(result.data).toEqual([]);
    expect(result.features).toEqual([]);
    expect(result.errors).toEqual([
      `An unexpected error occurred in fetchDataLayerData: ${unexpectedError.message}`,
    ]);
  });

  it('should handle getDataFromAPI returning a JSON array of objects', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      DataSource: {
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
    mockGetDataFromAPI.mockResolvedValue({ data: mockJsonArray, errors: [] });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(result.data).toEqual(mockJsonArray);
    expect(result.features).toEqual([]); // No features extracted for plain JSON array
    expect(result.errors).toEqual([]);
  });

  it('should collect errors from getDataResponse', async () => {
    const dataLayerId = 'test-layer-id';
    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      DataSource: {
        id: 'ds-id',
        name: 'Test DS',
        SourceConfiguration: { url: 'http://api.example.com/data' },
        SecurityConfiguration: {
          security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        },
      },
    };
    const malformedGeoJson = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature' }],
    }; // Missing properties

    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayer as any,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: `Bearer token-${fixedTimestamp}` },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      data: malformedGeoJson,
      errors: [],
    });

    const result = await fetchDataLayerData(dataLayerId, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
    });

    expect(result.data).toEqual([malformedGeoJson]);
    expect(result.features).toEqual([]);
    expect(result.errors).toContain(
      'Malformed GeoJSON feature (missing or invalid properties) at index 0.'
    );
  });
});
