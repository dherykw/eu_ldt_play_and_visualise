import { renderHook, waitFor } from '@testing-library/react';
import type {
  DetailedLayerConfig,
  SourceConfig,
  LayerConfig,
} from '../../../src/hooks/useLayerManager';
import { IApiService, CustomError } from '../../../src/services/api/IApiService';
import { useLayerManager } from '../../../src/hooks/useLayerManager';
import { LayerIdentifier } from '../../../src/models/map.model';

describe('useLayerManager', () => {
  let mockApiService: IApiService;

  beforeEach(() => {
    mockApiService = {
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      request: jest.fn(),
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return the correct initial state when no layers are provided', () => {
    const { result } = renderHook(() => useLayerManager(mockApiService, []));

    expect(result.current.sources).toEqual([]);
    expect(result.current.layers).toEqual([]);
    expect(result.current.errors).toEqual([]);
    expect(result.current.isLoading).toBe(false);
  });

  it('should fetch layers and transition from loading to success', async () => {
    const layerStubs: LayerIdentifier[] = [
      { id: 'layer1', configuration: { type: 'circle', sourceType: 'geojson' } },
    ];
    const mockResponse: DetailedLayerConfig = {
      id: 'layer-layer1',
      dataSource: { id: 'source-1', url: 'url-1' },
      configuration: { sourceType: 'geojson', type: 'circle' },
    };

    (mockApiService.request as jest.Mock).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useLayerManager(mockApiService, layerStubs));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/layer1/data', 'GET');
    expect(result.current.sources.length).toBe(1);
    expect(result.current.sources[0]).toEqual({
      id: 'source-1',
      type: 'geojson',
      url: 'url-1',
    } as SourceConfig);
    expect(result.current.layers.length).toBe(1);
    expect(result.current.layers[0]).toEqual({
      id: 'layer-layer1',
      source: 'source-1',
      type: 'circle',
      sourceType: 'geojson',
    } as LayerConfig);
    expect(result.current.errors).toEqual([]);
  });

  it('should handle fetch errors and report them', async () => {
    const layerStubs: LayerIdentifier[] = [{ id: 'fail-layer', configuration: {} }];
    const errorMessage = 'Failed to load fail-layer';
    const mockError = new CustomError(errorMessage, 'FETCH_ERROR');

    (mockApiService.request as jest.Mock).mockRejectedValue(mockError);

    const { result } = renderHook(() => useLayerManager(mockApiService, layerStubs));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
    expect(result.current.sources).toEqual([]);
    expect(result.current.layers).toEqual([]);
    expect(result.current.errors.length).toBe(1);
    expect(result.current.errors[0].layerId).toBe('fail-layer');
    expect(result.current.errors[0].message).toBe(errorMessage);
  });

  it('should not re-fetch layers that are already loaded', async () => {
    const layerStubs: LayerIdentifier[] = [
      { id: 'layer1', configuration: { type: 'circle', sourceType: 'geojson' } },
    ];
    (mockApiService.request as jest.Mock).mockResolvedValue({
      id: 'layer-layer1',
      dataSource: { id: 'source-1', url: 'url-1' },
      configuration: { sourceType: 'geojson', type: 'circle' },
    } as DetailedLayerConfig);

    const { result, rerender } = renderHook(
      (props: { stubs: LayerIdentifier[] }) => useLayerManager(mockApiService, props.stubs),
      { initialProps: { stubs: layerStubs } },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mockApiService.request).toHaveBeenCalledTimes(1);

    rerender({ stubs: layerStubs });

    expect(mockApiService.request).toHaveBeenCalledTimes(1);
  });

  it('should only fetch new layers when the config list is extended', async () => {
    const initialStubs: LayerIdentifier[] = [
      { id: 'layer1', configuration: { type: 'circle', sourceType: 'geojson' } },
    ];
    (mockApiService.request as jest.Mock)
      .mockResolvedValueOnce({
        id: 'layer-layer1',
        dataSource: { id: 'source-1', url: 'url-1' },
        configuration: { sourceType: 'geojson', type: 'circle' },
      } as DetailedLayerConfig)
      .mockResolvedValueOnce({
        id: 'layer-layer2',
        dataSource: { id: 'source-2', url: 'url-2' },
        configuration: { sourceType: 'geojson', type: 'fill' },
      } as DetailedLayerConfig);

    const { result, rerender } = renderHook(
      (props: { stubs: LayerIdentifier[] }) => useLayerManager(mockApiService, props.stubs),
      { initialProps: { stubs: initialStubs } },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mockApiService.request).toHaveBeenCalledTimes(1);

    const newStubs: LayerIdentifier[] = [
      { id: 'layer1', configuration: { type: 'circle', sourceType: 'geojson' } },
      { id: 'layer2', configuration: { type: 'fill', sourceType: 'geojson' } },
    ];
    rerender({ stubs: newStubs });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockApiService.request).toHaveBeenCalledTimes(2);
    expect(mockApiService.request).toHaveBeenLastCalledWith('dataLayers/layer2/data', 'GET');
    expect(result.current.layers.length).toBe(2);
    expect(result.current.layers[1]).toEqual({
      id: 'layer-layer2',
      source: 'source-2',
      type: 'fill',
      sourceType: 'geojson',
    } as LayerConfig);
  });
});
