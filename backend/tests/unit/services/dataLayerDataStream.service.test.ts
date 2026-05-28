// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import {
  getDataFromAPI,
  getDataFromDB,
} from '../../../src/services/dataLayerData.service';
import {
  sseFormat,
  streamDataLayerData,
  Streamer,
  StreamerWrapper,
} from '../../../src/services/dataLayerDataStream.service';
import { DataLayerType } from '../../../src/types/dataLayer.types';
import { SecurityType } from '../../../src/types/dataSource.types';
import { getAPIAuthInfo } from '../../../src/utils/dataLayerData/getAPIAuthInfo';
import { getUCSToken } from '../../../src/utils/dataLayerData/getUCSToken';
import { sharedEventEmitter } from '../../../src/utils/notifications/sharedEventEmitter';

const mockGetDataFromDB: Mock<typeof getDataFromDB> = vi.fn();
const mockGetAPIAuthInfo: Mock<typeof getAPIAuthInfo> = vi.fn();
const mockGetDataFromAPI: Mock<typeof getDataFromAPI> = vi.fn();
const mockGetUCSToken: Mock<typeof getUCSToken> = vi.fn();

const TEST_BEARER_TOKEN = `Bearer token-${Date.now()}`;

const mockStreamer: Streamer = {
  write: vi.fn(),
  close: vi.fn(),
  onClientDisconnect: vi.fn(),
  registerCleanup: vi.fn(),
  executeCleanup: vi.fn(),
};

const mockServices = {
  getDataFromDB: mockGetDataFromDB,
  getAPIAuthInfo: mockGetAPIAuthInfo,
  getDataFromAPI: mockGetDataFromAPI,
  getUCSToken: mockGetUCSToken,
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

const mockDataLayerRealTime = {
  ...mockDataLayerBase,
  id: '127',
  name: 'Test RealTime DataLayer',
  type: DataLayerType.REAL_TIME,
};

const mockApiData = {
  featureCollection: { type: 'FeatureCollection', features: [] },
  mapData: { version: 8, sources: {}, layers: [] },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal('process', { ...process, env: { ...process.env } });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('sseFormat', () => {
  it.each([
    [
      {
        data: { message: 'hello' },
        id: undefined,
        expected: { data: JSON.stringify({ message: 'hello' }) },
      },
    ],
    [
      {
        data: { message: 'hello' },
        id: '123',
        expected: { id: '123', data: JSON.stringify({ message: 'hello' }) },
      },
    ],
    [
      {
        data: ['item1', { item2: 'item2' }],
        id: undefined,
        expected: { data: JSON.stringify(['item1', { item2: 'item2' }]) },
      },
    ],
    [
      {
        data: {},
        id: undefined,
        expected: { data: JSON.stringify({}) },
      },
    ],
  ])('should format data correctly', ({ data, id, expected }) => {
    expect(sseFormat(data, id)).toStrictEqual(expected);
  });
});

describe('streamDataLayerData', () => {
  it.each([
    {
      layer: mockDataLayerBase,
      apiData: mockApiData.mapData,
      expectedProperties: [],
    },
    {
      layer: mockDataLayerStatic,
      apiData: mockApiData.featureCollection,
      expectedProperties: [],
    },
  ])(
    'should handle $layer.type by calling handleSingleEventSSE',
    async ({ layer, apiData, expectedProperties }) => {
      mockGetDataFromDB.mockResolvedValue({ dataLayer: layer, error: null });
      mockGetAPIAuthInfo.mockResolvedValue({
        headers: { Authorization: TEST_BEARER_TOKEN },
        errors: [],
      });
      mockGetDataFromAPI.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify(apiData)).buffer,
        headers: {},
        errors: [],
      });

      await streamDataLayerData(layer.id, mockStreamer, mockServices);

      expect(mockGetDataFromDB).toHaveBeenCalledWith(layer.id);
      expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
        layer.datasource.SecurityConfiguration
      );
      expect(mockGetDataFromAPI).toHaveBeenCalledWith(
        layer.datasource.SourceConfiguration.url,
        { Authorization: TEST_BEARER_TOKEN }
      );
      expect(mockStreamer.write).toHaveBeenCalledWith(
        sseFormat({
          data: apiData,
          properties: expectedProperties,
          attribution: null,
          batch: null,
        })
      );
      expect(mockStreamer.write).toHaveBeenCalledWith(
        sseFormat({ message: 'done' })
      );
      expect(mockStreamer.close).toHaveBeenCalledTimes(1);

      // Verify the order of calls
      const writeCalls = (mockStreamer.write as Mock).mock.calls;
      expect(writeCalls.length).toBe(2);
      expect(writeCalls[0][0]).toStrictEqual(
        sseFormat({
          data: apiData,
          properties: expectedProperties,
          attribution: null,
          batch: null,
        })
      );
      expect(writeCalls[1][0]).toStrictEqual(sseFormat({ message: 'done' }));
    }
  );

  it('should handle errors from fetchDataLayerData in handleSingleEventSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerBase,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new ArrayBuffer(0),
      headers: {},
      errors: ['API error 1', 'API error 2'],
    });

    await streamDataLayerData(mockDataLayerBase.id, mockStreamer, mockServices);

    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ errors: ['API error 1', 'API error 2'] }, 'error')
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle unexpected errors during fetchDataLayerData in handleSingleEventSSE', async () => {
    const unexpectedError = new Error('Something went wrong');
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerBase,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockRejectedValue(unexpectedError);

    await streamDataLayerData(mockDataLayerBase.id, mockStreamer, mockServices);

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

  it('should handle DataLayerType.SCHEDULED by streaming data periodically', async () => {
    const mockData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 20] },
          properties: { name: 'Location A', value: 100 },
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
      mockStreamer,
      mockServices
    );

    expect(mockGetDataFromDB).toHaveBeenCalledWith(mockDataLayerScheduled.id);
    expect(mockGetAPIAuthInfo).toHaveBeenCalledWith(
      mockDataLayerScheduled.datasource.SecurityConfiguration
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledWith(
      mockDataLayerScheduled.datasource.SourceConfiguration.url,
      { Authorization: mockAccessToken }
    );
    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({
        data: mockData,
        properties: ['name', 'value'],
        attribution: null,
        batch: null,
      })
    );
    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(1);
    expect(mockStreamer.onClientDisconnect).toHaveBeenCalledTimes(1);
    expect(mockStreamer.close).not.toHaveBeenCalled();

    vi.advanceTimersByTime(12 * 60 * 1000);
    await vi.runOnlyPendingTimersAsync();

    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(3);
  });

  it('should handle DataLayerType.REAL_TIME by calling handleLongLivedSSE', async () => {
    const mockData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [11, 12] },
          properties: { name: 'Location B', value: 200 },
        },
      ],
    };
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify(mockData)).buffer,
      headers: {},
      errors: [],
    });

    await streamDataLayerData(
      mockDataLayerRealTime.id,
      mockStreamer,
      mockServices
    );

    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({
        data: mockData,
        properties: ['name', 'value'],
        attribution: null,
        batch: null,
      })
    );
    expect(mockStreamer.close).not.toHaveBeenCalled();
    expect(mockStreamer.onClientDisconnect).toHaveBeenCalledTimes(1);
  });

  it('should not fetch and stream data if payload.dataLayerId does not match in handleRealTimeSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify(mockApiData.featureCollection)
      ).buffer,
      headers: {},
      errors: [],
    });

    const sharedEventEmitterOnSpy = vi.spyOn(sharedEventEmitter, 'on');
    sharedEventEmitterOnSpy.mockImplementation((event, handler) => {
      if (event === 'newNotification') {
        handler({ dataLayerId: 'non-matching-id' });
      }
      return sharedEventEmitter;
    });

    await streamDataLayerData(
      mockDataLayerRealTime.id,
      mockStreamer,
      mockServices
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(1);
    expect(mockStreamer.write).toHaveBeenCalledTimes(1);
    sharedEventEmitterOnSpy.mockRestore();
  });

  it('should fetch and stream data if payload.dataLayerId matches in handleRealTimeSSE', async () => {
    const mockData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [121, 122] },
          properties: { name: 'Location C', value: 300 },
        },
      ],
    };
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify(mockData)).buffer,
      headers: {},
      errors: [],
    });

    const sharedEventEmitterOnSpy = vi.spyOn(sharedEventEmitter, 'on');
    let storedEventHandler: Function | undefined;
    sharedEventEmitterOnSpy.mockImplementation((event, handler) => {
      if (event === 'newNotification') {
        storedEventHandler = handler;
      }
      return sharedEventEmitter;
    });

    await streamDataLayerData(
      mockDataLayerRealTime.id,
      mockStreamer,
      mockServices
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(1);
    expect(mockStreamer.write).toHaveBeenCalledTimes(1);

    // Simulate a new notification with a matching dataLayerId
    if (storedEventHandler) {
      await storedEventHandler({ datalayer_id: mockDataLayerRealTime.id });
    }

    expect(mockGetDataFromAPI).toHaveBeenCalledTimes(2);
    expect(mockStreamer.write).toHaveBeenCalledTimes(2);
    expect(mockStreamer.write).toHaveBeenLastCalledWith(
      sseFormat({
        data: mockData,
        properties: ['name', 'value'],
        attribution: null,
        batch: null,
      })
    );
    sharedEventEmitterOnSpy.mockRestore();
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

    await streamDataLayerData(
      unsupportedDataLayer.id,
      mockStreamer,
      mockServices
    );

    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat(
        { errors: [`Unsupported DataLayer type for SSE: UNSUPPORTED_TYPE`] },
        'data'
      )
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });

  it('should handle getDataFromDB error', async () => {
    const dbError = new Error('DB error');
    mockGetDataFromDB.mockResolvedValue({ dataLayer: null, error: dbError });

    await streamDataLayerData('any-id', mockStreamer, mockServices);

    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ errors: [dbError.message] }, 'data')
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
      mockStreamer,
      mockServices
    );

    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat(
        {
          errors: [
            `DataLayer with ID ${dataLayerWithoutDatasource.id} has no associated DataSource.`,
          ],
        },
        'data'
      )
    );
    expect(mockStreamer.close).toHaveBeenCalledTimes(1);
  });
});

describe('StreamerWrapper', () => {
  it('should execute registered cleanup functions', () => {
    const streamerWrapper = new StreamerWrapper(mockStreamer);
    const cleanupFn1 = vi.fn();
    const cleanupFn2 = vi.fn();

    streamerWrapper.registerCleanup(cleanupFn1);
    streamerWrapper.registerCleanup(cleanupFn2);
    streamerWrapper.executeCleanup();

    expect(cleanupFn1).toHaveBeenCalledTimes(1);
    expect(cleanupFn2).toHaveBeenCalledTimes(1);
    expect((streamerWrapper as any).cleanupFunctions.length).toBe(0);
  });

  it('should handle errors in cleanup functions without stopping other cleanups', () => {
    const streamerWrapper = new StreamerWrapper(mockStreamer);
    const cleanupFnWithError = vi.fn(() => {
      throw new Error('Cleanup error');
    });
    const cleanupFn2 = vi.fn();

    streamerWrapper.registerCleanup(cleanupFnWithError);
    streamerWrapper.registerCleanup(cleanupFn2);
    streamerWrapper.executeCleanup();

    expect(cleanupFnWithError).toHaveBeenCalledTimes(1);
    expect(cleanupFn2).toHaveBeenCalledTimes(1);
  });
});

describe('cleanup', () => {
  it('handleRealTimeSSE should unregister the event handler on cleanup', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify(mockApiData.featureCollection)
      ).buffer,
      headers: {},
      errors: [],
    });

    const sharedEventEmitterOffSpy = vi.spyOn(sharedEventEmitter, 'off');
    const registerCleanupSpy = vi.spyOn(
      StreamerWrapper.prototype,
      'registerCleanup'
    );
    const cleanupFns: Array<() => void> = [];
    registerCleanupSpy.mockImplementation((cleanupFn) => {
      cleanupFns.push(cleanupFn);
    });

    await streamDataLayerData(
      mockDataLayerRealTime.id,
      mockStreamer,
      mockServices
    );

    // Should register two cleanups: one for ping interval, one for event handler
    expect(registerCleanupSpy).toHaveBeenCalledTimes(2);
    expect(cleanupFns.length).toBe(2);

    // Execute all cleanup functions
    cleanupFns.forEach((fn) => fn());

    expect(sharedEventEmitterOffSpy).toHaveBeenCalledTimes(1);
    expect(sharedEventEmitterOffSpy).toHaveBeenCalledWith(
      'newNotification',
      expect.any(Function)
    );
    sharedEventEmitterOffSpy.mockRestore();
  });

  it('handleScheduledSSE should clear the timeout on client disconnect', async () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerScheduled,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify(mockApiData.featureCollection)
      ).buffer,
      headers: {},
      errors: [],
    });

    let onClientDisconnectCallback: (() => void) | undefined;
    const registerCleanupSpy = vi.spyOn(
      StreamerWrapper.prototype,
      'registerCleanup'
    );
    const cleanupFns: Array<() => void> = [];
    registerCleanupSpy.mockImplementation((cleanupFn) => {
      cleanupFns.push(cleanupFn);
    });
    vi.spyOn(mockStreamer, 'onClientDisconnect').mockImplementationOnce(
      (cb) => {
        onClientDisconnectCallback = cb;
      }
    );

    await streamDataLayerData(
      mockDataLayerScheduled.id,
      mockStreamer,
      mockServices
    );

    // Simulate client disconnect
    expect(onClientDisconnectCallback).toBeDefined();
    if (onClientDisconnectCallback) {
      onClientDisconnectCallback();
    }
    // Execute all cleanup functions (as StreamerWrapper would)
    cleanupFns.forEach((fn) => fn());

    expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
    expect(clearTimeoutSpy).toHaveBeenCalledWith(expect.any(Object));
  });
});

describe('handleLongLivedSSE', () => {
  it('should use default ping interval if SSE_PING_INTERVAL is not set', async () => {
    const fakeEnv = { ...process.env };
    delete fakeEnv.SSE_PING_INTERVAL;
    vi.stubGlobal('process', { ...process, env: fakeEnv });
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify({})).buffer,
      headers: {},
      errors: [],
    });
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    await streamDataLayerData(
      mockDataLayerRealTime.id,
      mockStreamer,
      mockServices
    );
    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 15000);
    setIntervalSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('should use SSE_PING_INTERVAL if set', async () => {
    const fakeEnv = { ...process.env, SSE_PING_INTERVAL: '20000' };
    vi.stubGlobal('process', { ...process, env: fakeEnv });
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify({})).buffer,
      headers: {},
      errors: [],
    });
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    await streamDataLayerData(
      mockDataLayerRealTime.id,
      mockStreamer,
      mockServices
    );
    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 20000);
    setIntervalSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});

describe('handleScheduledSSE', () => {
  it('should call onClientDisconnect', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerScheduled,
      error: null,
    });
    await streamDataLayerData(
      mockDataLayerScheduled.id,
      mockStreamer,
      mockServices
    );

    expect(mockStreamer.onClientDisconnect).toHaveBeenCalledTimes(1);
  });

  it('should handle errors from fetchDataLayerData in handleScheduledSSE', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerScheduled,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new ArrayBuffer(0),
      headers: {},
      errors: ['API error 1', 'API error 2'],
    });

    await streamDataLayerData(
      mockDataLayerScheduled.id,
      mockStreamer,
      mockServices
    );

    expect(mockStreamer.write).toHaveBeenCalledWith(
      sseFormat({ errors: ['API error 1', 'API error 2'] }, 'error')
    );
    expect(mockStreamer.close).not.toHaveBeenCalled();
  });

  it('should handle unexpected errors during fetchDataLayerData in handleScheduledSSE', async () => {
    const unexpectedError = new Error('Something went wrong');
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerScheduled,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockRejectedValue(unexpectedError);

    await streamDataLayerData(
      mockDataLayerScheduled.id,
      mockStreamer,
      mockServices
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
    expect(mockStreamer.close).not.toHaveBeenCalled();
  });
});

describe('handleRealTimeSSE', () => {
  it('should call onClientDisconnect and remove event listener on client disconnect', async () => {
    mockGetDataFromDB.mockResolvedValue({
      dataLayer: mockDataLayerRealTime,
      error: null,
    });
    mockGetAPIAuthInfo.mockResolvedValue({
      headers: { Authorization: TEST_BEARER_TOKEN },
      errors: [],
    });
    mockGetDataFromAPI.mockResolvedValue({
      body: new TextEncoder().encode(
        JSON.stringify(mockApiData.featureCollection)
      ).buffer,
      headers: {},
      errors: [],
    });

    const sharedEventEmitterOffSpy = vi.spyOn(sharedEventEmitter, 'off');
    const registerCleanupSpy = vi.spyOn(
      StreamerWrapper.prototype,
      'registerCleanup'
    );
    const cleanupFns: Array<() => void> = [];
    registerCleanupSpy.mockImplementation((cleanupFn) => {
      cleanupFns.push(cleanupFn);
    });
    let onClientDisconnectCallback: (() => void) | undefined;
    vi.spyOn(mockStreamer, 'onClientDisconnect').mockImplementationOnce(
      (callback) => {
        onClientDisconnectCallback = callback;
      }
    );

    await streamDataLayerData(
      mockDataLayerRealTime.id,
      mockStreamer,
      mockServices
    );

    expect(onClientDisconnectCallback).toBeDefined();
    if (onClientDisconnectCallback) {
      onClientDisconnectCallback();
    }
    // Execute all cleanup functions (as StreamerWrapper would)
    cleanupFns.forEach((fn) => fn());

    expect(sharedEventEmitterOffSpy).toHaveBeenCalledTimes(1);
    expect(sharedEventEmitterOffSpy).toHaveBeenCalledWith(
      'newNotification',
      expect.any(Function)
    );
    sharedEventEmitterOffSpy.mockRestore();
  });
});
