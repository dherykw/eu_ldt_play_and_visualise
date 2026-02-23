// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { CustomError, IApiService } from '../../../src/services/api';
import fetchMissingSourcesSSE from '../../../src/utils/fetchMissingSourcesSSE';

class MockEventSource {
  static readonly OPEN = 1;

  static readonly CLOSED = 2;

  url: string;

  onmessage: ((event: MessageEvent) => void) | null = null;

  onerror: ((event: Event) => void) | null = null;

  close: jest.Mock = jest.fn();

  readyState: number;

  constructor(url: string) {
    this.url = url;
    this.readyState = MockEventSource.OPEN;
    this.close.mockImplementation(() => {
      this.readyState = MockEventSource.CLOSED;
    });
  }
}

describe('fetchMissingSourcesSSE', () => {
  let mockApiService: IApiService;
  let mockEventSourceInstances: {
    [key: string]: MockEventSource;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    mockEventSourceInstances = {};

    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn((resourceName, onMessage, onError) => {
        const mockEventSource = new MockEventSource(resourceName);
        mockEventSource.onmessage = onMessage;
        mockEventSource.onerror = onError;
        mockEventSourceInstances[resourceName] = mockEventSource;
        return mockEventSource as unknown as EventSource;
      }),
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('should return empty arrays when no sources are missing', async () => {
    const layerIdsToFetch = ['id1', 'id2'];
    const existingSourceIds = new Set<string>(['id1', 'id2']);

    const { fetchedSources, errors } = await fetchMissingSourcesSSE(
      mockApiService,
      layerIdsToFetch,
      existingSourceIds,
    );

    expect(fetchedSources).toEqual([]);
    expect(errors).toEqual([]);
    expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
  });

  it('should fetch all missing sources successfully', async () => {
    const layerIdsToFetch = ['id1', 'id2'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const mockData2 = { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] } };

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];
    const eventSource2 = mockEventSourceInstances['dataLayers/id2/updateLayer?type=geo'];

    eventSource1?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
    );

    eventSource2?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ data: mockData2 }) }),
    );

    const { fetchedSources, errors } = await fetchPromise;

    expect(fetchedSources.length).toBe(2);
    expect(fetchedSources).toContainEqual({
      id: 'id1',
      type: 'geojson',
      data: mockData1,
      attribution: null,
    });
    expect(fetchedSources).toContainEqual({
      id: 'id2',
      type: 'geojson',
      data: mockData2,
      attribution: null,
    });
    expect(errors).toEqual([]);
  });

  it('should fetch only missing sources when some already exist', async () => {
    const layerIdsToFetch = ['id1', 'id2', 'id3'];
    const existingSourceIds = new Set<string>(['id2']);
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const mockData3 = { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] } };

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];
    const eventSource3 = mockEventSourceInstances['dataLayers/id3/updateLayer?type=geo'];

    eventSource1?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
    );

    eventSource3?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ data: mockData3 }) }),
    );

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
    expect(fetchedSources.length).toBe(2);
    expect(fetchedSources).toContainEqual({
      id: 'id1',
      type: 'geojson',
      data: mockData1,
      attribution: null,
    });
    expect(fetchedSources).toContainEqual({
      id: 'id3',
      type: 'geojson',
      data: mockData3,
      attribution: null,
    });
    expect(errors).toEqual([]);
  });

  it('should handle API response with embedded errors in message event', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    const apiErrorMessage = 'API error message for id1';

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    eventSource1?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ errors: [apiErrorMessage] }) }),
    );

    const { fetchedSources, errors } = await fetchPromise;

    expect(fetchedSources).toEqual([]);
    expect(errors).toEqual([
      {
        id: 'id1',
        type: 'layer',
        error: new CustomError(apiErrorMessage, 'API_RESPONSE_ERROR'),
      },
    ]);
  });

  it('should handle parse error in message event', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    // @ts-expect-error: Mocking EventSource
    globalThis.EventSource = { CLOSED: 2 };

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    eventSource1?.onmessage?.(new MessageEvent('message', { data: 'invalid json' }));

    const { fetchedSources, errors } = await fetchPromise;

    expect(fetchedSources).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0].id).toBe('id1');
    expect(errors[0].type).toBe('layer');
    expect(errors[0].error).toBeInstanceOf(CustomError);
    expect(errors[0].error.message).toContain('Failed to parse SSE data');
    expect(errors[0].error.code).toBe('PARSE_ERROR');
  });

  it('should retry on connection error and eventually fail', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);
    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    for (let i = 0; i < 6; i += 1) {
      eventSource1?.onerror?.(new Event('error'));
      jest.runAllTimers();
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(fetchedSources).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0].id).toBe('id1');
    expect(errors[0].error).toBeInstanceOf(CustomError);
    expect(errors[0].error.message).toBe('SSE connection timed out (no heartbeat received)');
    expect(errors[0].error.code).toBe('CONNECTION_ERROR');
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(6);
  });

  it('should handle heartbeat timeout', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    jest.advanceTimersByTime(40001);

    const { fetchedSources, errors } = await fetchPromise;

    expect(fetchedSources).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0].id).toBe('id1');
    expect(errors[0].error.message).toBe('SSE connection timed out (no heartbeat received)');
    expect(errors[0].error.code).toBe('CONNECTION_ERROR');
  });

  it('should handle a mix of successful fetches and errors', async () => {
    const layerIdsToFetch = ['id1', 'id2', 'id3'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const apiErrorMessage3 = 'API error for id3';

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];
    const eventSource3 = mockEventSourceInstances['dataLayers/id3/updateLayer?type=geo'];

    eventSource1?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
    );

    eventSource3?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ errors: [apiErrorMessage3] }) }),
    );

    // Simulate the connection failure for id2. It will attempt once, then retry 5 times.
    // The 6th error event will finally reject the promise.
    for (let i = 0; i < 6; i += 1) {
      const currentEventSource2 = mockEventSourceInstances['dataLayers/id2/updateLayer?type=geo'];

      // Trigger the connection error.
      currentEventSource2?.onerror?.(new Event('error'));

      // If this is not the last attempt that causes the final failure,
      // advance the clock precisely to the next scheduled retry timer.
      if (i < 5) {
        jest.advanceTimersToNextTimer();
      }
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1, attribution: null },
    ]);
    expect(errors).toHaveLength(2);
    expect(errors).toEqual(
      expect.arrayContaining([
        {
          id: 'id2',
          type: 'layer',
          error: new CustomError(
            'SSE connection failed after multiple retries',
            'CONNECTION_ERROR',
          ),
        },
        {
          id: 'id3',
          type: 'layer',
          error: new CustomError(apiErrorMessage3, 'API_RESPONSE_ERROR'),
        },
      ]),
    );
  });

  it('should handle "done" message and close without error', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    eventSource1?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
    );

    eventSource1?.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify({ message: 'done' }) }),
    );

    eventSource1?.onerror?.(new Event('error'));

    const { fetchedSources, errors } = await fetchPromise;

    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1, attribution: null },
    ]);
    expect(errors).toEqual([]);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
  });
});
