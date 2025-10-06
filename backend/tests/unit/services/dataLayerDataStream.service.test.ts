import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import {
  sseFormat,
  streamDataLayerData,
  Streamer,
  StreamerWrapper,
} from '../../../src/services/dataLayerDataStream.service';
import { DataLayerType } from '../../../src/types/dataLayer.types';
import {
  getDataFromDB,
  getAPIAuthInfo,
  getDataFromAPI,
  getCsrfHandshake,
} from '../../../src/services/dataLayerData.service';
import { SecurityType } from '../../../src/types/dataSource.types';

// Mock functions with side effects
const mockGetDataFromDB: Mock<typeof getDataFromDB> = vi.fn();
const mockGetAPIAuthInfo: Mock<typeof getAPIAuthInfo> = vi.fn();
const mockGetDataFromAPI: Mock<typeof getDataFromAPI> = vi.fn();
const mockGetCsrfHandshake: Mock<typeof getCsrfHandshake> = vi.fn();

const mockStreamer: Streamer = {
  write: vi.fn(),
  close: vi.fn(),
  onClientDisconnect: vi.fn(),
  registerCleanup: vi.fn(),
  executeCleanup: vi.fn(),
};

const mockDataLayerBase = {
  id: 'base-id',
  name: 'Base DataLayer',
  datasource_id: 'base-datasource-id',
  owner_id: 'owner-id',
  scope_id: 'scope-id',
  type: DataLayerType.BASE,
  configuration: {},
  datasource: {
    id: 'base-datasource-id',
    name: 'Base Datasource',
    url: 'http://base.example.com',
    security_type_id: SecurityType.OTHER,
    SourceConfiguration: {
      id: 'base-source-config-id',
      url: 'http://base.example.com/source',
      headers: {},
    },
    SecurityConfiguration: {
      id: 'base-security-config-id',
      security_type_id: SecurityType.OTHER,
    },
  },
};

const mockDataLayerStatic = {
  ...mockDataLayerBase,
  id: '124',
  name: 'Test Static DataLayer',
  type: DataLayerType.STATIC,
};

const mockDataLayerScheduled = {
  ...mockDataLayerBase,
  id: '125',
  name: 'Test Scheduled DataLayer',
  type: DataLayerType.SCHEDULED,
};

const mockDataLayerScenario = {
  ...mockDataLayerBase,
  id: '126',
  name: 'Test Scenario DataLayer',
  type: DataLayerType.SCENARIO,
};

const mockDataLayerRealTime = {
  ...mockDataLayerBase,
  id: '127',
  name: 'Test RealTime DataLayer',
  type: DataLayerType.REAL_TIME,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  mockGetDataFromDB.mockClear();
  mockGetAPIAuthInfo.mockClear();
  mockGetDataFromAPI.mockClear();
  mockGetCsrfHandshake.mockClear();
  (mockStreamer.write as Mock).mockClear();
  (mockStreamer.close as Mock).mockClear();
  (mockStreamer.onClientDisconnect as Mock).mockClear();
});

describe('sseFormat', () => {
  it('should format data into an SSE message with only data', () => {
    const data = { message: 'hello' };
    const expected = 'data: {"message":"hello"}\n\n';
    expect(sseFormat(data)).toBe(expected);
  });

  it('should format data into an SSE message with data and event', () => {
    const data = { message: 'hello' };
    const event = 'greeting';
    const expected = 'event: greeting\ndata: {"message":"hello"}\n\n';
    expect(sseFormat(data, event)).toBe(expected);
  });

  it('should format data into an SSE message with data, event, and id', () => {
    const data = { message: 'hello' };
    const event = 'greeting';
    const id = '123';
    const expected = 'id: 123\nevent: greeting\ndata: {"message":"hello"}\n\n';
    expect(sseFormat(data, event, id)).toBe(expected);
  });

  it('should handle different data types', () => {
    const data = ['item1', 'item2'];
    const expected = 'data: ["item1","item2"]\n\n';
    expect(sseFormat(data)).toBe(expected);
  });

  it('should handle empty data', () => {
    const data = {};
    const expected = 'data: {}\n\n';
    expect(sseFormat(data)).toBe(expected);
  });
});

describe('streamDataLayerData', () => {
  it('should handle DataLayerType.BASE by calling handleSingleEventSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerBase,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: 'Bearer token' },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({ version: 8, sources: {}, layers: [] })
      ).buffer,
      headers: {},
      errors: [],
    });

    await streamDataLayerData(mockDataLayerBase.id, 'cookie', mockStreamer, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
      getCsrfHandshake: mockGetCsrfHandshake,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerBase.id);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayerBase.datasource.SecurityConfiguration,
      'cookie'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayerBase.datasource.SourceConfiguration.url,
      { Authorization: 'Bearer token' }
    );
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({
        data: { version: 8, sources: {}, layers: [] },
        properties: [],
      })
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle errors from fetchDataLayerData in handleSingleEventSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerBase,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: 'Bearer token' },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({ version: 8, sources: {}, layers: [] })
      ).buffer,
      headers: {},
      errors: ['API error 1', 'API error 2'], // Simulate errors from fetchDataLayerData
    });

    await streamDataLayerData(mockDataLayerBase.id, 'cookie', mockStreamer, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
      getCsrfHandshake: mockGetCsrfHandshake,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerBase.id);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayerBase.datasource.SecurityConfiguration,
      'cookie'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayerBase.datasource.SourceConfiguration.url,
      { Authorization: 'Bearer token' }
    );
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ errors: ['API error 1', 'API error 2'] }, 'error')
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle DataLayerType.STATIC by calling handleSingleEventSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerStatic,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: 'Bearer token' },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify({ type: 'FeatureCollection', features: [] })
      ).buffer,
      headers: {},
      errors: [],
    });

    await streamDataLayerData(mockDataLayerStatic.id, 'cookie', mockStreamer, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
      getCsrfHandshake: mockGetCsrfHandshake,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerStatic.id);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayerStatic.datasource.SecurityConfiguration,
      'cookie'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayerStatic.datasource.SourceConfiguration.url,
      { Authorization: 'Bearer token' }
    );
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({
        data: { type: 'FeatureCollection', features: [] },
        properties: [],
      })
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle unexpected errors during fetchDataLayerData in handleSingleEventSSE', async () => {
    const unexpectedError = new Error('Something went wrong during API call');
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerBase,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: 'Bearer token' },
      errors: [],
    });
    mockGetDataFromAPI.mockRejectedValue(unexpectedError); // Simulate an unexpected error

    await streamDataLayerData(mockDataLayerBase.id, 'cookie', mockStreamer, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
      getCsrfHandshake: mockGetCsrfHandshake,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerBase.id);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayerBase.datasource.SecurityConfiguration,
      'cookie'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayerBase.datasource.SourceConfiguration.url,
      { Authorization: 'Bearer token' }
    );
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat(
        {
          errors: [
            `An unexpected error occurred in fetchDataLayerData: ${unexpectedError.message}`,
          ],
        },
        'error'
      )
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle DataLayerType.SCHEDULED by calling handleLongLivedSSE and stream data periodically', async () => {
    const mockData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: {
            name: 'Location A',
            value: 100,
            'geo:json': { some: 'data' },
            hasLocation: true,
          },
        },
      ],
    };
    const mockAccessToken = `Bearer token-${Date.now()}`;
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerScheduled,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: mockAccessToken },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify(mockData)).buffer,
      headers: {},
      errors: [],
    });

    await streamDataLayerData(
      mockDataLayerScheduled.id,
      'cookie',
      mockStreamer,
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      }
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerScheduled.id);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayerScheduled.datasource.SecurityConfiguration,
      'cookie'
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayerScheduled.datasource.SourceConfiguration.url,
      { Authorization: mockAccessToken }
    );
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ data: mockData, properties: ['name', 'value'] })
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(1); // Called once initially
    expect(mockStreamer.onClientDisconnect).toHaveBeenCalledTimes(1);
    expect(mockStreamer.close).not.toHaveBeenCalled(); // Long-lived SSE should not close immediately

    // Advance timers to trigger the next scheduled call
    vi.advanceTimersByTime(12 * 60 * 1000);
    await vi.runOnlyPendingTimersAsync();
    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(3); // Called once initially, and once after interval
    expect(mockStreamer.write).toHaveBeenCalledTimes(3); // Called once initially, and once after interval
  });

  it('should handle DataLayerType.SCENARIO by calling handleLongLivedSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerScenario,
      error: null,
    });

    await streamDataLayerData(
      mockDataLayerScenario.id,
      'cookie',
      mockStreamer,
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      }
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerScenario.id);
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ errors: ['Scenario SSE is not yet implemented.'] }, 'error')
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
    expect(mockStreamer.onClientDisconnect).toHaveBeenCalledTimes(1);
  });

  it('should handle DataLayerType.REAL_TIME by calling handleLongLivedSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });

    await streamDataLayerData(
      mockDataLayerRealTime.id,
      'cookie',
      mockStreamer,
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      }
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerRealTime.id);
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ errors: ['Real-Time SSE is not yet implemented.'] }, 'error')
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
    expect(mockStreamer.onClientDisconnect).toHaveBeenCalledTimes(1);
  });

  it('should handle unsupported DataLayerType for streamDataLayerData', async () => {
    const unsupportedDataLayer = {
      ...mockDataLayerBase,
      type: 'UNSUPPORTED_TYPE' as DataLayerType,
    };
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: unsupportedDataLayer,
      error: null,
    });

    await streamDataLayerData(unsupportedDataLayer.id, 'cookie', mockStreamer, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
      getCsrfHandshake: mockGetCsrfHandshake,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith(unsupportedDataLayer.id);
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat(
        { errors: [`Unsupported DataLayer type for SSE: UNSUPPORTED_TYPE`] },
        'error'
      )
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle getDataFromDB error', async () => {
    const dbError = new Error('DB error');
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: null,
      error: dbError,
    });

    await streamDataLayerData('any-id', 'cookie', mockStreamer, {
      getDataFromDB: mockGetDataFromDB,
      getAPIAuthInfo: mockGetAPIAuthInfo,
      getDataFromAPI: mockGetDataFromAPI,
      getCsrfHandshake: mockGetCsrfHandshake,
    });

    expect(mockGetDataFromDB).toHaveBeenCalledWith('any-id');
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ errors: [dbError.message] }, 'error')
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle missing datasource', async () => {
    const dataLayerWithoutDatasource = {
      ...mockDataLayerBase,
      datasource: undefined,
    };
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: dataLayerWithoutDatasource,
      error: null,
    });

    await streamDataLayerData(
      dataLayerWithoutDatasource.id,
      'cookie',
      mockStreamer,
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      }
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(
      dataLayerWithoutDatasource.id
    );
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat(
        {
          errors: [
            `DataLayer with ID ${dataLayerWithoutDatasource.id} has no associated DataSource.`,
          ],
        },
        'error'
      )
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });
});

describe('StreamerWrapper', () => {
  it('should execute registered cleanup functions', () => {
    const mockOriginalStreamer: Streamer = {
      write: vi.fn(),
      close: vi.fn(),
      onClientDisconnect: vi.fn(),
      registerCleanup: vi.fn(),
      executeCleanup: vi.fn(),
    };
    const streamerWrapper = new StreamerWrapper(mockOriginalStreamer);
    const cleanupFn1 = vi.fn();
    const cleanupFn2 = vi.fn();

    streamerWrapper.registerCleanup(cleanupFn1);
    streamerWrapper.registerCleanup(cleanupFn2);
    streamerWrapper.executeCleanup();

    expect(cleanupFn1).toHaveBeenCalledTimes(1);
    expect(cleanupFn2).toHaveBeenCalledTimes(1);
    // Ensure cleanupFunctions array is cleared
    expect((streamerWrapper as any).cleanupFunctions.length).toBe(0);
  });

  it('should handle errors in cleanup functions without stopping other cleanups', () => {
    const mockOriginalStreamer: Streamer = {
      write: vi.fn(),
      close: vi.fn(),
      onClientDisconnect: vi.fn(),
      registerCleanup: vi.fn(),
      executeCleanup: vi.fn(),
    };
    const streamerWrapper = new StreamerWrapper(mockOriginalStreamer);
    const cleanupFnWithError = vi.fn(() => {
      throw new Error('Cleanup error');
    });
    const cleanupFn2 = vi.fn();

    streamerWrapper.registerCleanup(cleanupFnWithError);
    streamerWrapper.registerCleanup(cleanupFn2);
    streamerWrapper.executeCleanup();

    expect(cleanupFnWithError).toHaveBeenCalledTimes(1);
    expect(cleanupFn2).toHaveBeenCalledTimes(1); // Should still be called
    expect((streamerWrapper as any).cleanupFunctions.length).toBe(0);
  });
});

describe('handleLongLivedSSE', () => {
  it('should call onClientDisconnect', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerScheduled,
      error: null,
    });

    await streamDataLayerData(
      mockDataLayerScheduled.id,
      'cookie',
      mockStreamer,
      {
        getDataFromDB: mockGetDataFromDB,
        getAPIAuthInfo: mockGetAPIAuthInfo,
        getDataFromAPI: mockGetDataFromAPI,
        getCsrfHandshake: mockGetCsrfHandshake,
      }
    );

    expect(mockStreamer.onClientDisconnect).toHaveBeenCalledTimes(1);
  });
});
