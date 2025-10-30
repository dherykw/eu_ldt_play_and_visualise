// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, waitFor, act } from '@testing-library/react';
import useMapData from '../../../src/hooks/useMapData';
import { IApiService, CustomError } from '../../../src/services/api';
import { MapDataResponse } from '../../../src/components/Maps/maps.interfaces';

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
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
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
      sseHandlers[`dataLayers/${layer2Id}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockLayer2Data }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);

    expect(result.current.mapSources).toEqual([
      { id: layer1Id, type: 'geojson', data: mockLayer1Data },
      { id: layer2Id, type: 'geojson', data: mockLayer2Data },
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
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');

      expect(result.current.mapSources).toEqual([]);
      expect(result.current.mapErrors).toEqual([{ id: mapId, type: 'map', error: mockError }]);
    });

    it('should handle individual layer data fetch errors gracefully', async () => {
      const mapId = 'mapWithLayerErrors';
      const layer1Id = 'layerC';
      const layer2Id = 'layerD';
      const layer3Id = 'layerE';

      const mockMapDataResponse: MapDataResponse = {
        layers: [{ id: layer1Id }, { id: layer2Id }, { id: layer3Id }],
      };

      const mockLayer1Data = { feature: 'dataC' };
      const mockLayer2Error = new CustomError('Failed to fetch layer D', 'LAYER_FETCH_ERROR');
      const mockLayer3Data = { feature: 'dataE' };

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
        expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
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
        expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
          `dataLayers/${layer3Id}/updateLayer?type=geo`,
          expect.any(Function),
          expect.any(Function),
        );
      });

      act(() => {
        sseHandlers[`dataLayers/${layer1Id}/updateLayer?type=geo`].onMessage({
          data: JSON.stringify({ data: mockLayer1Data }),
        } as MessageEvent);
        sseHandlers[`dataLayers/${layer2Id}/updateLayer?type=geo`].onError({
          data: JSON.stringify({ errors: [mockLayer2Error.message] }),
        } as MessageEvent);
        sseHandlers[`dataLayers/${layer3Id}/updateLayer?type=geo`].onMessage({
          data: JSON.stringify({ data: mockLayer3Data }),
        } as MessageEvent);
      });

      await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

      expect(mockApiService.request).toHaveBeenCalledTimes(1);
      expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(3);

      expect(result.current.mapSources).toEqual([
        { id: layer1Id, type: 'geojson', data: mockLayer1Data },
        { id: layer3Id, type: 'geojson', data: mockLayer3Data },
      ]);
      expect(result.current.mapErrors).toEqual([
        {
          id: layer2Id,
          type: 'layer',
          error: new CustomError(mockLayer2Error.message, 'API_RESPONSE_ERROR'),
        },
      ]);
    });

    it('should handle unknown error types for map data fetch', async () => {
      const mapId = 'mapUnknownError';
      const unknownError = new Error('Something unexpected happened');

      (mockApiService.request as jest.Mock).mockRejectedValueOnce(unknownError);

      const { result } = renderHook(() => useMapData(mockApiService, mapId));

      await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

      expect(mockApiService.request).toHaveBeenCalledTimes(1);
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');

      expect(result.current.mapSources).toEqual([]);
      expect(result.current.mapErrors[0].id).toBe(mapId);
      expect(result.current.mapErrors[0].type).toBe('map');
      expect(result.current.mapErrors[0].error).toBeInstanceOf(CustomError);
      expect(result.current.mapErrors[0].error.message).toBe('Unknown error');
      expect(result.current.mapErrors[0].error.code).toBe('UNKNOWN_ERROR');
    });

    it('should handle unknown error types for layer data fetch', async () => {
      const mapId = 'mapWithUnknownLayerError';
      const layerId = 'layerUnknown';
      const unknownError = new Error('Layer data corrupted');

      const mockMapDataResponse: MapDataResponse = {
        layers: [{ id: layerId }],
      };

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
        expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
          `dataLayers/${layerId}/updateLayer?type=geo`,
          expect.any(Function),
          expect.any(Function),
        );
      });

      act(() => {
        sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onError({
          data: JSON.stringify({ errors: [unknownError.message] }),
        } as MessageEvent);
      });

      await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

      expect(mockApiService.request).toHaveBeenCalledTimes(1);
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
      expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);

      expect(result.current.mapSources).toEqual([]);
      expect(result.current.mapErrors[0].id).toBe(layerId);
      expect(result.current.mapErrors[0].type).toBe('layer');
      expect(result.current.mapErrors[0].error).toBeInstanceOf(CustomError);
      expect(result.current.mapErrors[0].error.message).toBe('Layer data corrupted');
      expect(result.current.mapErrors[0].error.code).toBe('API_RESPONSE_ERROR');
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
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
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
      sseHandlers[`dataLayers/${anotherLayerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ data: mockAnotherLayerData }),
      } as MessageEvent);
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);

    expect(result.current.mapSources).toEqual([
      { id: layerId, type: 'geojson', data: mockLayerData },
      { id: anotherLayerId, type: 'geojson', data: mockAnotherLayerData },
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
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId1}`, 'GET');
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
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([
      { id: layerId1, type: 'geojson', data: mockLayerData1 },
    ]);
    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);

    (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockMapDataResponse2);

    await act(async () => {
      rerender({ apiService: mockApiService, id: mapId2 });
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId2}`, 'GET');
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
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([
      { id: layerId2, type: 'geojson', data: mockLayerData2 },
    ]);
    expect(mockApiService.request).toHaveBeenCalledTimes(2);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
  });
});
