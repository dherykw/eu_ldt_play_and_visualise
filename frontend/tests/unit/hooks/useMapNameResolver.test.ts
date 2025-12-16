// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { renderHook, waitFor } from '@testing-library/react';
import { useMapNameResolver } from '../../../src/hooks/useMapNameResolver';
import useList from '../../../src/hooks/useList';
import { useApiService } from '../../../src/context/ApiServiceContext';
import { MapsModel } from '../../../src/models/maps.model';
import { CustomError } from '../../../src/services/api/IApiService';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/hooks/useList');
jest.mock('../../../src/context/ApiServiceContext');

const mockUseList = useList as jest.MockedFunction<typeof useList>;
const mockUseApiService = useApiService as jest.MockedFunction<typeof useApiService>;

describe('useMapNameResolver', () => {
  const mockApiService = {} as ReturnType<typeof useApiService>;
  const mockSetTrigger = jest.fn();
  const mockGetAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseApiService.mockReturnValue(mockApiService);
  });

  it('should initialize with empty name and loading state', () => {
    mockUseList.mockReturnValue({
      data: [],
      error: null,
      loading: true,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver('map-1'));

    expect(result.current.mapName).toBe('');
    expect(result.current.isLoading).toBe(true);
  });

  it('should call setTrigger on mount', () => {
    mockUseList.mockReturnValue({
      data: [],
      error: null,
      loading: false,
      getAll: mockGetAll,
      setTrigger: mockSetTrigger,
    });

    renderHook(() => useMapNameResolver('map-1'));

    expect(mockSetTrigger).toHaveBeenCalledWith(expect.any(Number));
  });

  it('should resolve map name when map is found', async () => {
    const mockMaps: MapsModel[] = [
      {
        id: 'map-1',
        name: 'Test Map 1',
        scope: 'PUBLIC',
        description: 'Description 1',
        style_url: 'url1',
        layers: [],
        plots: [],
        municipalities: [],
      },
      {
        id: 'map-2',
        name: 'Test Map 2',
        description: 'Description 2',
        scope: 'PRIVATE',
        style_url: 'url2',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    mockUseList.mockReturnValue({
      data: mockMaps,
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver('map-1'));

    await waitFor(() => {
      expect(result.current.mapName).toBe('Test Map 1');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should return unknown_map when map is not found', async () => {
    const mockMaps: MapsModel[] = [
      {
        id: 'map-1',
        name: 'Test Map 1',
        description: 'Description 1',
        scope: 'PUBLIC',
        style_url: 'url1',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    mockUseList.mockReturnValue({
      data: mockMaps,
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver('map-999'));

    await waitFor(() => {
      expect(result.current.mapName).toBe('common.unknown_map');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should return unknown_map when mapId is undefined', async () => {
    mockUseList.mockReturnValue({
      data: [],
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver(undefined));

    await waitFor(() => {
      expect(result.current.mapName).toBe('common.unknown_map');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should return unknown_map when there is an error', async () => {
    const apiError = new Error('API Error') as CustomError;
    apiError.code = '500';

    mockUseList.mockReturnValue({
      data: [],
      error: apiError,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver('map-1'));

    await waitFor(() => {
      expect(result.current.mapName).toBe('common.unknown_map');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should return unknown_map when mapsData is empty', async () => {
    mockUseList.mockReturnValue({
      data: [],
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver('map-1'));

    await waitFor(() => {
      expect(result.current.mapName).toBe('common.unknown_map');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should not update state while loading', () => {
    mockUseList.mockReturnValue({
      data: [],
      error: null,
      loading: true,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver('map-1'));

    expect(result.current.mapName).toBe('');
    expect(result.current.isLoading).toBe(true);
  });

  it('should update mapName when mapId changes', async () => {
    const mockMaps: MapsModel[] = [
      {
        id: 'map-1',
        name: 'Test Map 1',
        description: 'Description 1',
        scope: 'PUBLIC',
        style_url: 'url1',
        layers: [],
        plots: [],
        municipalities: [],
      },
      {
        id: 'map-2',
        name: 'Test Map 2',
        description: 'Description 2',
        scope: 'PRIVATE',
        style_url: 'url2',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    mockUseList.mockReturnValue({
      data: mockMaps,
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result, rerender } = renderHook(({ mapId }) => useMapNameResolver(mapId), {
      initialProps: { mapId: 'map-1' },
    });

    await waitFor(() => {
      expect(result.current.mapName).toBe('Test Map 1');
    });

    rerender({ mapId: 'map-2' });

    await waitFor(() => {
      expect(result.current.mapName).toBe('Test Map 2');
    });
  });

  it('should handle transition from loading to loaded state', async () => {
    const mockMaps: MapsModel[] = [
      {
        id: 'map-1',
        name: 'Test Map 1',
        description: 'Description 1',
        scope: 'PUBLIC',
        style_url: 'url1',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    mockUseList.mockReturnValue({
      data: [],
      error: null,
      loading: true,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result, rerender } = renderHook(() => useMapNameResolver('map-1'));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.mapName).toBe('');

    mockUseList.mockReturnValue({
      data: mockMaps,
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    rerender();

    await waitFor(() => {
      expect(result.current.mapName).toBe('Test Map 1');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should use apiService from context', () => {
    mockUseList.mockReturnValue({
      data: [],
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderHook(() => useMapNameResolver('map-1'));

    expect(mockUseApiService).toHaveBeenCalled();
    expect(mockUseList).toHaveBeenCalledWith(mockApiService, 'maps');
  });

  it('should return unknown_map when mapsData is null', async () => {
    mockUseList.mockReturnValue({
      data: null as unknown as MapsModel[],
      error: null,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver('map-1'));

    await waitFor(() => {
      expect(result.current.mapName).toBe('common.unknown_map');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should handle error and mapId being undefined together', async () => {
    const apiError = new Error('API Error') as CustomError;
    apiError.code = '500';

    mockUseList.mockReturnValue({
      data: [],
      error: apiError,
      loading: false,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(() => useMapNameResolver(undefined));

    await waitFor(() => {
      expect(result.current.mapName).toBe('common.unknown_map');
      expect(result.current.isLoading).toBe(false);
    });
  });
});
