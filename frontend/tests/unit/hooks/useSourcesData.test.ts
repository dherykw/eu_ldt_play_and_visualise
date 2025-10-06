import { renderHook, waitFor, act } from '@testing-library/react';
import useSourcesData from '../../../src/hooks/useSourcesData';
import { IApiService, CustomError } from '../../../src/services/api';
import { MapDataResponse } from '../../../src/components/Maps/maps.interfaces';

describe('useSourcesData', () => {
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

    const { result } = renderHook(() => useSourcesData(mockApiService, 'map1'));

    expect(result.current.mapSources).toEqual([]);
    expect(result.current.isLoadingMapData).toBe(true);
    expect(result.current.mapErrors).toEqual([]);

    await waitFor(() => {
      expect(result.current.isLoadingMapData).toBe(false);
    });
  });

  it('should handle no map_id by returning initial state and not fetching data', async () => {
    const { result } = renderHook(() => useSourcesData(mockApiService, ''));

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

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce(mockMapDataResponse)
      .mockResolvedValueOnce({ data: mockLayer1Data })
      .mockResolvedValueOnce({ data: mockLayer2Data });

    const { result } = renderHook(() => useSourcesData(mockApiService, mapId));

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(mockApiService.request).toHaveBeenCalledTimes(3);
    expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
    expect(mockApiService.request).toHaveBeenCalledWith(
      `dataLayers/${layer1Id}/updateLayer`,
      'GET',
    );
    expect(mockApiService.request).toHaveBeenCalledWith(
      `dataLayers/${layer2Id}/updateLayer`,
      'GET',
    );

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

      const { result } = renderHook(() => useSourcesData(mockApiService, mapId));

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

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce(mockMapDataResponse)
        .mockResolvedValueOnce({ data: mockLayer1Data })
        .mockRejectedValueOnce(mockLayer2Error)
        .mockResolvedValueOnce({ data: mockLayer3Data });

      const { result } = renderHook(() => useSourcesData(mockApiService, mapId));

      await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

      expect(mockApiService.request).toHaveBeenCalledTimes(4);
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
      expect(mockApiService.request).toHaveBeenCalledWith(
        `dataLayers/${layer1Id}/updateLayer`,
        'GET',
      );
      expect(mockApiService.request).toHaveBeenCalledWith(
        `dataLayers/${layer2Id}/updateLayer`,
        'GET',
      );
      expect(mockApiService.request).toHaveBeenCalledWith(
        `dataLayers/${layer3Id}/updateLayer`,
        'GET',
      );

      expect(result.current.mapSources).toEqual([
        { id: layer1Id, type: 'geojson', data: mockLayer1Data },
        { id: layer3Id, type: 'geojson', data: mockLayer3Data },
      ]);
      expect(result.current.mapErrors).toEqual([
        { id: layer2Id, type: 'layer', error: mockLayer2Error },
      ]);
    });

    it('should handle unknown error types for map data fetch', async () => {
      const mapId = 'mapUnknownError';
      const unknownError = new Error('Something unexpected happened');

      (mockApiService.request as jest.Mock).mockRejectedValueOnce(unknownError);

      const { result } = renderHook(() => useSourcesData(mockApiService, mapId));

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

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce(mockMapDataResponse)
        .mockRejectedValueOnce(unknownError);

      const { result } = renderHook(() => useSourcesData(mockApiService, mapId));

      await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

      expect(mockApiService.request).toHaveBeenCalledTimes(2);
      expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
      expect(mockApiService.request).toHaveBeenCalledWith(
        `dataLayers/${layerId}/updateLayer`,
        'GET',
      );

      expect(result.current.mapSources).toEqual([]);
      expect(result.current.mapErrors[0].id).toBe(layerId);
      expect(result.current.mapErrors[0].type).toBe('layer');
      expect(result.current.mapErrors[0].error).toBeInstanceOf(CustomError);
      expect(result.current.mapErrors[0].error.message).toBe('Unknown error');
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

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce(mockMapDataResponse)
      .mockResolvedValueOnce({ data: mockLayerData })
      .mockResolvedValueOnce({ data: mockAnotherLayerData });

    const { result } = renderHook(() => useSourcesData(mockApiService, mapId));

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));

    expect(mockApiService.request).toHaveBeenCalledTimes(3);
    expect(mockApiService.request).toHaveBeenCalledWith(`maps/${mapId}`, 'GET');
    expect(mockApiService.request).toHaveBeenCalledWith(`dataLayers/${layerId}/updateLayer`, 'GET');
    expect(mockApiService.request).toHaveBeenCalledWith(
      `dataLayers/${anotherLayerId}/updateLayer`,
      'GET',
    );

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

    const mockMapDataResponse1: MapDataResponse = { layers: [{ id: layerId1 }] };
    const mockLayerData1 = { feature: 'dataX' };

    const mockMapDataResponse2: MapDataResponse = { layers: [{ id: layerId2 }] };
    const mockLayerData2 = { feature: 'dataY' };

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce(mockMapDataResponse1)
      .mockResolvedValueOnce({ data: mockLayerData1 });

    const { result, rerender } = renderHook(
      ({ apiService, id }) => useSourcesData(apiService, id),
      {
        initialProps: { apiService: mockApiService, id: mapId1 },
      },
    );

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([
      { id: layerId1, type: 'geojson', data: mockLayerData1 },
    ]);
    expect(mockApiService.request).toHaveBeenCalledTimes(2);

    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce(mockMapDataResponse2)
      .mockResolvedValueOnce({ data: mockLayerData2 });

    await act(async () => {
      rerender({ apiService: mockApiService, id: mapId2 });
    });

    await waitFor(() => expect(result.current.isLoadingMapData).toBe(false));
    expect(result.current.mapSources).toEqual([
      { id: layerId2, type: 'geojson', data: mockLayerData2 },
    ]);
    expect(mockApiService.request).toHaveBeenCalledTimes(4);
  });
});
