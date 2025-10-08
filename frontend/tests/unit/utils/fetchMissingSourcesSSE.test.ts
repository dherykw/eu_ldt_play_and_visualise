import fetchMissingSourcesSSE from '../../../src/utils/fetchMissingSourcesSSE';
import { IApiService, CustomError } from '../../../src/services/api';

describe('fetchMissingSourcesSSE', () => {
  let mockApiService: IApiService;
  let mockEventSourceInstances: {
    [key: string]: {
      close: jest.Mock;
      onmessage: ((event: MessageEvent) => void) | null;
      onerror: ((event: Event) => void) | null;
    };
  };

  beforeEach(() => {
    mockEventSourceInstances = {};

    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn((resourceName, onMessage, onError) => {
        const mockEventSource = {
          close: jest.fn(),
          onmessage: onMessage,
          onerror: onError,
        };
        mockEventSourceInstances[resourceName] = mockEventSource;
        return mockEventSource as unknown as EventSource;
      }),
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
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

    // Simulate SSE messages for id1
    if (eventSource1 && eventSource1.onmessage) {
      eventSource1.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
      );
    }

    // Simulate SSE messages for id2
    if (eventSource2 && eventSource2.onmessage) {
      eventSource2.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ data: mockData2 }) }),
      );
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/id1/updateLayer?type=geo',
      expect.any(Function),
      expect.any(Function),
    );
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/id2/updateLayer?type=geo',
      expect.any(Function),
      expect.any(Function),
    );
    expect(
      mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(
      mockEventSourceInstances['dataLayers/id2/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1 },
      { id: 'id2', type: 'geojson', data: mockData2 },
    ]);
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

    // Simulate SSE messages for id1
    if (eventSource1 && eventSource1.onmessage) {
      eventSource1.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
      );
    }

    // Simulate SSE messages for id3
    if (eventSource3 && eventSource3.onmessage) {
      eventSource3.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ data: mockData3 }) }),
      );
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/id1/updateLayer?type=geo',
      expect.any(Function),
      expect.any(Function),
    );
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/id3/updateLayer?type=geo',
      expect.any(Function),
      expect.any(Function),
    );
    expect(
      mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(
      mockEventSourceInstances['dataLayers/id3/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1 },
      { id: 'id3', type: 'geojson', data: mockData3 },
    ]);
    expect(errors).toEqual([]);
  });

  it('should handle API response with embedded errors in message event', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    const apiErrorMessage = 'API error message for id1';

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    if (eventSource1 && eventSource1.onmessage) {
      eventSource1.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ errors: [apiErrorMessage] }) }),
      );
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
    expect(
      mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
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

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    if (eventSource1 && eventSource1.onmessage) {
      eventSource1.onmessage(new MessageEvent('message', { data: 'invalid json' }));
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
    expect(
      mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0].id).toBe('id1');
    expect(errors[0].type).toBe('layer');
    expect(errors[0].error.name).toBe('Error'); // Changed from CustomError
    expect(errors[0].error.message).toContain('Failed to parse SSE data');
    expect(errors[0].error.code).toBe('PARSE_ERROR');
  });

  it('should handle API response with embedded errors in error event', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    const apiErrorMessage = 'API error message from error event for id1';

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    if (eventSource1 && eventSource1.onerror) {
      eventSource1.onerror(
        new MessageEvent('error', { data: JSON.stringify({ errors: [apiErrorMessage] }) }),
      );
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
    expect(
      mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([]);
    expect(errors).toEqual([
      {
        id: 'id1',
        type: 'layer',
        error: new CustomError(apiErrorMessage, 'API_RESPONSE_ERROR'),
      },
    ]);
  });

  it('should handle parse error in error event', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    if (eventSource1 && eventSource1.onerror) {
      eventSource1.onerror(new MessageEvent('error', { data: 'invalid json for error' }));
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
    expect(
      mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0].id).toBe('id1');
    expect(errors[0].type).toBe('layer');
    expect(errors[0].error.name).toBe('Error');
    expect(errors[0].error.message).toContain('Failed to parse SSE error event data');
    expect(errors[0].error.code).toBe('PARSE_ERROR');
  });

  it('should handle generic SSE connection error', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    if (eventSource1 && eventSource1.onerror) {
      eventSource1.onerror(new Event('error')); // Generic error event without data
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
    expect(
      mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'].close,
    ).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([]);
    expect(errors).toEqual([
      {
        id: 'id1',
        type: 'layer',
        error: new CustomError('SSE connection error occurred', 'CONNECTION_ERROR'),
      },
    ]);
  });

  it('should handle empty layerIdsToFetch array', async () => {
    const layerIdsToFetch: string[] = [];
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

  it('should handle empty existingSourceIds set', async () => {
    const layerIdsToFetch = ['id1'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];

    if (eventSource1 && eventSource1.onmessage) {
      eventSource1.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
      );
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
    expect(fetchedSources).toEqual([{ id: 'id1', type: 'geojson', data: mockData1 }]);
    expect(errors).toEqual([]);
  });

  it('should handle a mix of successful fetches and errors', async () => {
    const layerIdsToFetch = ['id1', 'id2', 'id3'];
    const existingSourceIds = new Set<string>();
    const mockData1 = { type: 'FeatureCollection', features: [] };
    const apiErrorMessage2 = 'API error message for id2';
    const mockData3 = { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] } };

    const fetchPromise = fetchMissingSourcesSSE(mockApiService, layerIdsToFetch, existingSourceIds);

    const eventSource1 = mockEventSourceInstances['dataLayers/id1/updateLayer?type=geo'];
    const eventSource2 = mockEventSourceInstances['dataLayers/id2/updateLayer?type=geo'];
    const eventSource3 = mockEventSourceInstances['dataLayers/id3/updateLayer?type=geo'];

    // Simulate SSE messages for id1
    if (eventSource1 && eventSource1.onmessage) {
      eventSource1.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ data: mockData1 }) }),
      );
    }

    // Simulate SSE error for id2
    if (eventSource2 && eventSource2.onerror) {
      eventSource2.onerror(
        new MessageEvent('error', { data: JSON.stringify({ errors: [apiErrorMessage2] }) }),
      );
    }

    // Simulate SSE message for id3
    if (eventSource3 && eventSource3.onmessage) {
      eventSource3.onmessage(
        new MessageEvent('message', { data: JSON.stringify({ data: mockData3 }) }),
      );
    }

    const { fetchedSources, errors } = await fetchPromise;

    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(3);
    expect(fetchedSources).toEqual([
      { id: 'id1', type: 'geojson', data: mockData1 },
      { id: 'id3', type: 'geojson', data: mockData3 },
    ]);
    expect(errors).toEqual([
      {
        id: 'id2',
        type: 'layer',
        error: new CustomError(apiErrorMessage2, 'API_RESPONSE_ERROR'),
      },
    ]);
  });
});
