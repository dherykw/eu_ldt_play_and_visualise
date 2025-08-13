import { renderHook, waitFor } from '@testing-library/react';
import useNewMapSources from '../../../src/hooks/useNewMapSources';
import { IApiService, CustomError } from '../../../src/services/api/IApiService';
import { MapSource, MapError, LayerConfig } from '../../../src/components/Maps/maps.interfaces';
import fetchMissingSources from '../../../src/utils/fetchMissingSources';

jest.mock('../../../src/utils/fetchMissingSources');

const mockFetchMissingSources = fetchMissingSources as jest.MockedFunction<
  typeof fetchMissingSources
>;

describe('useNewMapSources', () => {
  let mockApiService: IApiService;
  let mockSetAllMapSources: jest.Mock;
  let mockSetNewSourceErrors: jest.Mock;
  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
    } as unknown as IApiService;
    mockSetAllMapSources = jest.fn();
    mockSetNewSourceErrors = jest.fn();
    mockFetchMissingSources.mockClear();
  });

  it('should not fetch if isLoadingMapData is true', () => {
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

    expect(mockFetchMissingSources).not.toHaveBeenCalled();
  });

  it('should fetch missing sources when required and not existing', async () => {
    mockFetchMissingSources.mockResolvedValueOnce({
      fetchedSources: [{ id: 'source1', type: 'geojson', data: {} }] as MapSource[],
      errors: [],
    });

    renderHook(
      ({ layers, mapSources, allMapSources, isLoadingMapData }) => {
        const params = {
          apiService: mockApiService,
          layers,
          mapSources,
          allMapSources,
          isLoadingMapData,
          setAllMapSources: mockSetAllMapSources,
          setNewSourceErrors: mockSetNewSourceErrors,
        };
        return useNewMapSources(params);
      },
      {
        initialProps: {
          layers: [{ id: 'layer1' } as LayerConfig],
          mapSources: [],
          allMapSources: [],
          isLoadingMapData: false,
        },
      },
    );

    await waitFor(() => {
      expect(mockFetchMissingSources).toHaveBeenCalledWith(mockApiService, ['layer1'], new Set());
    });

    await waitFor(() => {
      expect(mockSetAllMapSources).toHaveBeenCalledWith(expect.any(Function));
    });
    const updateFunction = mockSetAllMapSources.mock.calls[0][0];
    const expectedNewSources = [{ id: 'source1', type: 'geojson', data: {} }];
    expect(updateFunction([])).toEqual(expectedNewSources);
    expect(mockSetNewSourceErrors).toHaveBeenCalledWith([]);
  });

  it('should update errors if fetchMissingSources returns errors', async () => {
    const mockError: MapError = {
      id: 'error1',
      type: 'map',
      error: new CustomError('Failed to fetch', 'FETCH_ERROR'),
    };
    mockFetchMissingSources.mockResolvedValueOnce({
      fetchedSources: [],
      errors: [mockError],
    });

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: 'layer1' } as LayerConfig],
        mapSources: [],
        allMapSources: [],
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    await waitFor(() => {
      expect(mockSetNewSourceErrors).toHaveBeenCalledWith([mockError]);
    });
    expect(mockSetAllMapSources).not.toHaveBeenCalled();
  });

  it('should handle general fetch errors', async () => {
    mockFetchMissingSources.mockRejectedValueOnce(new Error('Network error'));

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: 'layer1' } as LayerConfig],
        mapSources: [],
        allMapSources: [],
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    await waitFor(() => {
      expect(mockSetNewSourceErrors).toHaveBeenLastCalledWith([
        expect.objectContaining({
          id: expect.stringContaining('fetch-error'),
          type: 'map',
          error: expect.objectContaining({ message: 'Network error', code: 'FETCH_ERROR' }),
        }),
      ]);
    });
    expect(mockSetAllMapSources).not.toHaveBeenCalled();
  });

  it('should not fetch if no missing sources', () => {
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

    expect(mockFetchMissingSources).not.toHaveBeenCalled();
    expect(mockSetNewSourceErrors).not.toHaveBeenCalled();
    expect(mockSetAllMapSources).not.toHaveBeenCalled();
  });

  it('should merge new sources with existing allMapSources', async () => {
    mockFetchMissingSources.mockResolvedValueOnce({
      fetchedSources: [{ id: 'newSource', type: 'geojson', data: {} }] as MapSource[],
      errors: [],
    });

    const initialAllMapSources: MapSource[] = [{ id: 'existingSource', type: 'geojson', data: {} }];

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: 'newSource' } as LayerConfig],
        mapSources: [],
        allMapSources: initialAllMapSources,
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    await waitFor(() => {
      expect(mockFetchMissingSources).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(mockSetAllMapSources).toHaveBeenCalledWith(expect.any(Function));
    });
    const updateFunction = mockSetAllMapSources.mock.calls[0][0];
    const expectedNewSources = [
      { id: 'existingSource', type: 'geojson', data: {} },
      { id: 'newSource', type: 'geojson', data: {} },
    ];
    expect(updateFunction(initialAllMapSources)).toEqual(expectedNewSources);
  });

  it('should not add duplicate sources if already in allMapSources', async () => {
    mockFetchMissingSources.mockResolvedValueOnce({
      fetchedSources: [{ id: 'existingSource', type: 'geojson', data: {} }] as MapSource[],
      errors: [],
    });

    const initialAllMapSources: MapSource[] = [{ id: 'existingSource', type: 'geojson', data: {} }];

    renderHook(() => {
      const params = {
        apiService: mockApiService,
        layers: [{ id: 'existingSource' } as LayerConfig],
        mapSources: [],
        allMapSources: initialAllMapSources,
        isLoadingMapData: false,
        setAllMapSources: mockSetAllMapSources,
        setNewSourceErrors: mockSetNewSourceErrors,
      };
      return useNewMapSources(params);
    });

    expect(mockFetchMissingSources).not.toHaveBeenCalled();

    expect(mockSetAllMapSources).not.toHaveBeenCalled();
  });
});
