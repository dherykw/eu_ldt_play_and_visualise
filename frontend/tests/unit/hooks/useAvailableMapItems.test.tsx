// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import useAvailableMapItems from '../../../src/hooks/useAvailableMapItems';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import useList from '../../../src/hooks/useList';
import { extractMapLayers, extractMapPlots } from '../../../src/pages/Report/utils/reportsUtils';
import { MapsModel } from '../../../src/models/maps.model';

jest.mock('../../../src/hooks/useList');
jest.mock('../../../src/pages/Report/utils/reportsUtils');
jest.mock('react-router-dom', () => ({
  useParams: jest.fn(),
}));

const mockUseList = useList as jest.MockedFunction<typeof useList>;
const mockExtractMapLayers = extractMapLayers as jest.MockedFunction<typeof extractMapLayers>;
const mockExtractMapPlots = extractMapPlots as jest.MockedFunction<typeof extractMapPlots>;
const mockUseParams = jest.requireMock('react-router-dom').useParams;

describe('useAvailableMapItems', () => {
  const mockApiService = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  };

  const mockSetTrigger = jest.fn();
  const mockGetAll = jest.fn();

  const createMockUseListReturn = (data: MapsModel[], loading = false) => ({
    data,
    loading,
    error: null,
    setTrigger: mockSetTrigger,
    getAll: mockGetAll,
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiServiceContext.Provider value={mockApiService as unknown as never}>
      {children}
    </ApiServiceContext.Provider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseParams.mockReturnValue({ mapId: 'map1' });
    mockUseList.mockReturnValue(createMockUseListReturn([]));
    mockExtractMapLayers.mockReturnValue([]);
    mockExtractMapPlots.mockReturnValue([]);
  });

  it('should return initial state while loading', () => {
    mockUseList.mockReturnValue(createMockUseListReturn([], true));

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    expect(result.current.allMapsLoading).toBe(true);
    expect(result.current.mapImage).toBeNull();
    expect(result.current.availableLayers).toEqual([]);
    expect(result.current.availablePlots).toEqual([]);
  });

  it('should call setTrigger on mount', () => {
    renderHook(() => useAvailableMapItems(), { wrapper });

    expect(mockSetTrigger).toHaveBeenCalledWith(expect.any(Number));
  });

  it('should extract layers and plots when map is found', async () => {
    const mockMaps: MapsModel[] = [
      {
        id: 'map1',
        name: 'Test Map',
        map_image: 'https://example.com/image.png',
      } as MapsModel,
    ];

    const mockLayers = [
      { id: 'layer1', name: 'Layer 1' },
      { id: 'layer2', name: 'Layer 2' },
    ];

    const mockPlots = [
      { id: 'plot1', name: 'Plot 1' },
      { id: 'plot2', name: 'Plot 2' },
    ];

    mockUseList.mockReturnValue(createMockUseListReturn(mockMaps));
    mockExtractMapLayers.mockReturnValue(mockLayers);
    mockExtractMapPlots.mockReturnValue(mockPlots);

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });

    expect(mockExtractMapLayers).toHaveBeenCalledWith(mockMaps[0]);
    expect(mockExtractMapPlots).toHaveBeenCalledWith(mockMaps[0]);
    expect(result.current.mapImage).toBe('https://example.com/image.png');
    expect(result.current.availableLayers).toEqual(mockLayers);
    expect(result.current.availablePlots).toEqual(mockPlots);
  });

  it('should set null image when map has no map_image', async () => {
    const mockMaps: MapsModel[] = [
      {
        id: 'map1',
        name: 'Test Map',
      } as MapsModel,
    ];

    mockUseList.mockReturnValue(createMockUseListReturn(mockMaps));

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.mapImage).toBeNull();
    });
  });

  it('should clear data when map is not found', async () => {
    const mockMaps: MapsModel[] = [
      {
        id: 'map2',
        name: 'Other Map',
      } as MapsModel,
    ];

    mockUseList.mockReturnValue(createMockUseListReturn(mockMaps));

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.mapImage).toBeNull();
      expect(result.current.availableLayers).toEqual([]);
      expect(result.current.availablePlots).toEqual([]);
    });
  });

  it('should clear data when maps data is empty', async () => {
    mockUseList.mockReturnValue(createMockUseListReturn([]));

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.mapImage).toBeNull();
      expect(result.current.availableLayers).toEqual([]);
      expect(result.current.availablePlots).toEqual([]);
    });
  });

  it('should clear data when maps data is null', async () => {
    mockUseList.mockReturnValue(createMockUseListReturn([]));

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.mapImage).toBeNull();
      expect(result.current.availableLayers).toEqual([]);
      expect(result.current.availablePlots).toEqual([]);
    });
  });

  it('should not update state while loading', async () => {
    mockUseList.mockReturnValue(
      createMockUseListReturn([{ id: 'map1', name: 'Test Map' }] as MapsModel[], true),
    );

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    expect(mockExtractMapLayers).not.toHaveBeenCalled();
    expect(mockExtractMapPlots).not.toHaveBeenCalled();
    expect(result.current.allMapsLoading).toBe(true);
  });

  it('should handle mapId being undefined', async () => {
    mockUseParams.mockReturnValue({ mapId: undefined });

    mockUseList.mockReturnValue(
      createMockUseListReturn([{ id: 'map1', name: 'Test Map' }] as MapsModel[]),
    );

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.mapImage).toBeNull();
      expect(result.current.availableLayers).toEqual([]);
      expect(result.current.availablePlots).toEqual([]);
    });
  });
});
