// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { MapDataResponse } from '../../../src/components/Maps/maps.interfaces';
import useMapData from '../../../src/hooks/useMapData';
import { CustomError, IApiService } from '../../../src/services/api';

describe('useMapData', () => {
  let mockApiService: IApiService;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn(),
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return initial state correctly', async () => {
    (mockApiService.request as jest.Mock).mockResolvedValueOnce({ layers: [] });

    const { result } = renderHook(() => useMapData(mockApiService, 'map1'));

    expect(result.current.mapSources).toEqual([]);
    expect(result.current.isLoadingMapData).toBe(true);
    expect(result.current.mapErrors).toEqual([]);

    await waitFor(() => {
      expect(result.current.isLoadingMapData).toBe(false);
    });
  });

  it('should handle no map_id by returning initial state and not fetching data', async () => {
    const { result } = renderHook(() => useMapData(mockApiService, ''));

    await waitFor(() => {
      expect(result.current.isLoadingMapData).toBe(false);
    });

    expect(result.current.mapSources).toEqual([]);
    expect(result.current.mapErrors).toEqual([]);
    expect(mockApiService.request).not.toHaveBeenCalled();
  });

  it('should fetch map data and layer data successfully', async () => {
    const mapId = 'map123';
    const layer1Id = 'layerA';
    const layer2Id = 'layerB';

    const mockMapDataResponse: MapDataResponse = {
      layers: [{ id: layer1Id }, { id: layer2Id }],
    };

    const mockLayer1Data = { feature: 'data1' };
    const mockLayer2Data = { feature: 'data2' };

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse);

    type SseHandler = {
      onMessage: (event: MessageEvent) => void;
      onError: (event: Event) => void;
    };
    const sseHandlers: Record<string, SseHandler> = {};
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (resourceName, onMessage, onError) => {
        sseHandlers[resourceName] = { onMessage, onError };
        return { close: jest.fn() };
      },
    );

    const { result } = renderHook(() => useMapData(mockApiService, mapId));

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mapId}`,
        'GET',
        expect.objectContaining({ signal: expect.any(Object) }),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layer1Id}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layer2Id}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layer1Id}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockLayer1Data }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layer1Id}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layer2Id}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockLayer2Data }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layer2Id}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);

    expect(result.current.mapSources).toEqual([
      { id: layer1Id, type: 'geojson', data: mockLayer1Data, attribution: '' },
      { id: layer2Id, type: 'geojson', data: mockLayer2Data, attribution: '' },
    ]);
    expect(result.current.mapErrors).toEqual([]);
  });

  describe('Error Handling', () => {
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });

    it('should handle map data fetch error', async () => {
      const mapId = 'mapError';
      const mockError = new CustomError('Failed to fetch map data', 'MAP_FETCH_ERROR');

      (mockApiService.request as jest.Mock).mockRejectedValueOnce(mockError);

      const { result } = renderHook(() => useMapData(mockApiService, mapId));

      await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

      expect(mockApiService.request).toHaveBeenCalledTimes(1);
      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mapId}`,
        'GET',
        expect.objectContaining({ signal: expect.any(Object) }),
      );

      expect(result.current.mapSources).toEqual([]);
      expect(result.current.mapErrors).toEqual([{ id: mapId, type: 'map', error: mockError }]);
    });

    it('should handle unknown error types for map data fetch', async () => {
      const mapId = 'mapUnknownError';
      const unknownError = new Error('Something unexpected happened');

      (mockApiService.request as jest.Mock).mockRejectedValueOnce(unknownError);

      const { result } = renderHook(() => useMapData(mockApiService, mapId));

      await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

      expect(mockApiService.request).toHaveBeenCalledTimes(1);
      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mapId}`,
        'GET',
        expect.objectContaining({ signal: expect.any(Object) }),
      );

      expect(result.current.mapSources).toEqual([]);
      expect(result.current.mapErrors[0].id).toBe(mapId);
      expect(result.current.mapErrors[0].type).toBe('map');
      expect(result.current.mapErrors[0].error).toBeInstanceOf(CustomError);
      expect(result.current.mapErrors[0].error.message).toBe('Failed to fetch map metadata');
      expect(result.current.mapErrors[0].error.code).toBe('UNKNOWN_ERROR');
    });
  });

  it('should fetch data only once for duplicate layer IDs within the same map data response', async () => {
    const mapId = 'mapWithDuplicates';
    const layerId = 'duplicateLayer';
    const anotherLayerId = 'anotherLayer';

    const mockMapDataResponse: MapDataResponse = {
      layers: [{ id: layerId }, { id: layerId }, { id: anotherLayerId }],
    };

    const mockLayerData = { feature: 'duplicateData' };
    const mockAnotherLayerData = { feature: 'anotherData' };

    type SseHandler = {
      onMessage: (event: MessageEvent) => void;
      onError: (event: Event) => void;
    };
    const sseHandlers: Record<string, SseHandler> = {};
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (resourceName, onMessage, onError) => {
        sseHandlers[resourceName] = { onMessage, onError };
        return { close: jest.fn() };
      },
    );

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse);

    const { result } = renderHook(() => useMapData(mockApiService, mapId));

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mapId}`,
        'GET',
        expect.objectContaining({ signal: expect.any(Object) }),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${anotherLayerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockLayerData }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${anotherLayerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockAnotherLayerData }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${anotherLayerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);

    expect(result.current.mapSources).toEqual([
      { id: layerId, type: 'geojson', data: mockLayerData, attribution: '' },
      { id: anotherLayerId, type: 'geojson', data: mockAnotherLayerData, attribution: '' },
    ]);
    expect(result.current.mapErrors).toEqual([]);
  });

  it('should clear cache and refetch data when dependencies change', async () => {
    const mapId1 = 'mapA';
    const mapId2 = 'mapB';
    const layerId1 = 'layerX';
    const layerId2 = 'layerY';

    type SseHandler = {
      onMessage: (event: MessageEvent) => void;
      onError: (event: Event) => void;
    };
    const sseHandlers: Record<string, SseHandler> = {};
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (resourceName, onMessage, onError) => {
        sseHandlers[resourceName] = { onMessage, onError };
        return { close: jest.fn() };
      },
    );

    const mockMapDataResponse1: MapDataResponse = { layers: [{ id: layerId1 }] };
    const mockLayerData1 = { feature: 'dataX' };

    const mockMapDataResponse2: MapDataResponse = { layers: [{ id: layerId2 }] };
    const mockLayerData2 = { feature: 'dataY' };

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse1);

    const { result, rerender } = renderHook(({ apiService, id }) => useMapData(apiService, id), {
      initialProps: { apiService: mockApiService, id: mapId1 },
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mapId1}`,
        'GET',
        expect.objectContaining({ signal: expect.any(Object) }),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId1}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId1}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockLayerData1 }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layerId1}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([
      { id: layerId1, type: 'geojson', data: mockLayerData1, attribution: '' },
    ]);
    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse2);

    await act(async () => {
      rerender({ apiService: mockApiService, id: mapId2 });
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledWith(
        `maps/${mapId2}`,
        'GET',
        expect.objectContaining({ signal: expect.any(Object) }),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId2}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId2}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockLayerData2 }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layerId2}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([
      { id: layerId1, type: 'geojson', data: mockLayerData1, attribution: '' },
      { id: layerId2, type: 'geojson', data: mockLayerData2, attribution: '' },
    ]);
    expect(mockApiService.request).toHaveBeenCalledTimes(2);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
  });

  it('should handle response with no layers property', async () => {
    const mapId = 'mapNoLayers';
    (mockApiService.request as jest.Mock).mockResolvedValueOnce({});
    const { result } = renderHook(() => useMapData(mockApiService, mapId));
    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([]);
    expect(result.current.mapErrors).toEqual([]);
    expect(mockApiService.request).toHaveBeenCalledTimes(1);
  });

  it('should not set error if fetch is aborted', async () => {
    const mapId = 'mapAbort';
    const abortError = new Error('Request aborted');
    abortError.name = 'AbortError';
    (mockApiService.request as jest.Mock).mockRejectedValueOnce(abortError);

    const { result } = renderHook(() => useMapData(mockApiService, mapId));

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([]);
    expect(result.current.mapErrors).toEqual([]);
    expect(mockApiService.request).toHaveBeenCalledTimes(1);
  });

  it('should return batchData for resources that include batch information', async () => {
    const mapId = 'mapWithBatch';
    const layerId = 'layerWithBatch';

    const mockMapDataResponse: MapDataResponse = {
      layers: [{ id: layerId }],
    };

    const mockBatch = {
      parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1', '2'] }],
      executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
    };

    type SseHandler = {
      onMessage: (event: MessageEvent) => void;
      onError: (event: Event) => void;
    };
    const sseHandlers: Record<string, SseHandler> = {};
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (resourceName, onMessage, onError) => {
        sseHandlers[resourceName] = { onMessage, onError };
        return { close: jest.fn() };
      },
    );

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse);

    const { result } = renderHook(() => useMapData(mockApiService, mapId));

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({
          data: { type: 'FeatureCollection', features: [] },
          attribution: 'Test Attribution',
          batch: mockBatch,
        }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(result.current.batchData).toEqual([{ id: layerId, batch: mockBatch }]);
  });

  it('should return empty batchData when resources have no batch information', async () => {
    const mapId = 'mapNoBatch';
    const layerId = 'layerNoBatch';

    const mockMapDataResponse: MapDataResponse = {
      layers: [{ id: layerId }],
    };

    type SseHandler = {
      onMessage: (event: MessageEvent) => void;
      onError: (event: Event) => void;
    };
    const sseHandlers: Record<string, SseHandler> = {};
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (resourceName, onMessage, onError) => {
        sseHandlers[resourceName] = { onMessage, onError };
        return { close: jest.fn() };
      },
    );

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse);

    const { result } = renderHook(() => useMapData(mockApiService, mapId));

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: { type: 'FeatureCollection', features: [] } }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(result.current.batchData).toEqual([]);
  });

  it('should return both standard and bid-specific sources with batch layers', async () => {
    const mapId = 'mapWithBid';
    const layerId = 'targetLayer';
    const otherLayerId = 'otherLayer';
    const executionId = 'exec-123';

    const mockMapDataResponse: MapDataResponse = {
      layers: [{ id: layerId }, { id: otherLayerId }],
    };

    const mockLayerData = { type: 'FeatureCollection', features: [{ type: 'Feature' }] };
    const mockOtherLayerData = { type: 'FeatureCollection', features: [{ type: 'Feature' }] };

    type SseHandler = {
      onMessage: (event: MessageEvent) => void;
      onError: (event: Event) => void;
    };
    const sseHandlers: Record<string, SseHandler> = {};
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (resourceName, onMessage, onError) => {
        sseHandlers[resourceName] = { onMessage, onError };
        return { close: jest.fn() };
      },
    );

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse);

    const bids = { [layerId]: executionId };
    const { result } = renderHook(() => useMapData(mockApiService, mapId, [], bids));

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${otherLayerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer?type=geo&bid=${executionId}`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo&bid=${executionId}`].onMessage({
        data: JSON.stringify({ data: mockLayerData, attribution: 'Attr1' }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo&bid=${executionId}`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${otherLayerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockOtherLayerData, attribution: 'Attr2' }),
      } as MessageEvent);

      sseHandlers[`dataLayers/${otherLayerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ message: 'done' }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(result.current.mapSources).toEqual([
      { id: layerId, type: 'geojson', data: mockLayerData, attribution: 'Attr1' },
      {
        id: `${layerId}::${executionId}`,
        type: 'geojson',
        data: mockLayerData,
        attribution: 'Attr1',
      },
      { id: otherLayerId, type: 'geojson', data: mockOtherLayerData, attribution: 'Attr2' },
    ]);
  });
});
