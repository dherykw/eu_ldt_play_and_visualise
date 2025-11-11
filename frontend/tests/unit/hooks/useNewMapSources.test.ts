// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, waitFor, act } from '@testing-library/react';
import useNewMapSources from '../../../src/hooks/useNewMapSources';
import { IApiService, CustomError } from '../../../src/services/api/IApiService';
import { MapSource, MapError, LayerConfig } from '../../../src/components/Maps/maps.interfaces';

describe('useNewMapSources', () => {
  let mockApiService: IApiService;
  let mockSetAllMapSources: jest.Mock;
  let mockSetNewSourceErrors: jest.Mock;
  type SseHandler = {
    onMessage: (event: MessageEvent) => void;
    onError: (event: Event) => void;
  };
  let sseHandlers: Record<string, SseHandler>;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
      subscribeToSse: jest.fn(),
    } as unknown as IApiService;
    mockSetAllMapSources = jest.fn();
    mockSetNewSourceErrors = jest.fn();

    sseHandlers = {};
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (resourceName, onMessage, onError) => {
        sseHandlers[resourceName] = { onMessage, onError };
        return { close: jest.fn() };
      },
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should not subscribe if isLoadingMapData is true', () => {
    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: 'layer1' } as LayerConfig],
        mapSources: [],
        allMapSources: [],
        isLoadingMapData: true,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
  });

  it('should subscribe and add new sources when they are missing', async () => {
    const layerId = 'layer1';
    const newSource: MapSource = {
      id: layerId,
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    };

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: layerId } as LayerConfig],
        mapSources: [],
        allMapSources: [],
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify(newSource),
      } as MessageEvent);
    });

    await waitFor(() => {
      expect(mockSetAllMapSources).toHaveBeenCalledWith(expect.any(Function));
    });

    const updater = mockSetAllMapSources.mock.calls[0][0];
    expect(updater([])).toEqual([newSource]);
    expect(mockSetNewSourceErrors).toHaveBeenCalledWith([]);
  });

  it('should set an error when the SSE event contains an error message', async () => {
    const layerId = 'layer1';
    const errorMessage = 'Failed to fetch';
    const mockError: MapError = {
      id: layerId,
      type: 'layer',
      error: new CustomError(errorMessage, 'API_RESPONSE_ERROR'),
    };

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: layerId } as LayerConfig],
        mapSources: [],
        allMapSources: [],
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ errors: [errorMessage] }),
      } as MessageEvent);
    });

    await waitFor(() => {
      expect(mockSetNewSourceErrors).toHaveBeenCalledWith([mockError]);
    });
    expect(mockSetAllMapSources).not.toHaveBeenCalled();
  });

  it('should handle general subscription errors', async () => {
    const layerId = 'layer1';
    const unknownError = new Error('Network error');

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: layerId } as LayerConfig],
        mapSources: [],
        allMapSources: [],
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer?type=geo`,
        expect.any(Function),
        expect.any(Function),
      );
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify({ errors: [unknownError.message] }),
      } as MessageEvent);
    });

    await waitFor(() => {
      expect(mockSetNewSourceErrors).toHaveBeenLastCalledWith([
        expect.objectContaining({
          id: layerId,
          type: 'layer',
          error: expect.objectContaining({
            message: unknownError.message,
            code: 'API_RESPONSE_ERROR',
          }),
        }),
      ]);
    });
    expect(mockSetAllMapSources).not.toHaveBeenCalled();
  });

  it('should not subscribe if the source already exists in mapSources', () => {
    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: 'layer1' } as LayerConfig],
        mapSources: [{ id: 'layer1', type: 'geojson', data: {} }] as MapSource[],
        allMapSources: [],
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
  });

  it('should merge new sources with existing allMapSources', async () => {
    const layerId = 'newSource';
    const newSource: MapSource = { id: layerId, type: 'geojson', data: {} };
    const initialAllMapSources: MapSource[] = [{ id: 'existingSource', type: 'geojson', data: {} }];

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: layerId } as LayerConfig],
        mapSources: [],
        allMapSources: initialAllMapSources,
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalled();
    });

    act(() => {
      sseHandlers[`dataLayers/${layerId}/updateLayer?type=geo`].onMessage({
        data: JSON.stringify(newSource),
      } as MessageEvent);
    });

    await waitFor(() => {
      expect(mockSetAllMapSources).toHaveBeenCalledWith(expect.any(Function));
    });

    const updater = mockSetAllMapSources.mock.calls[0][0];
    const expectedMergedSources = [...initialAllMapSources, newSource];
    expect(updater(initialAllMapSources)).toEqual(expectedMergedSources);
  });

  it('should not subscribe if the source already exists in allMapSources', () => {
    const existingSourceId = 'existingSource';
    const initialAllMapSources: MapSource[] = [{ id: existingSourceId, type: 'geojson', data: {} }];

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: existingSourceId } as LayerConfig],
        mapSources: [],
        allMapSources: initialAllMapSources,
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
  });
});
