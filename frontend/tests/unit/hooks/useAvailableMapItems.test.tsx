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
import { MapsModel } from '../../../src/models/maps.model';

jest.mock('react-router-dom', () => ({
  useParams: jest.fn(),
}));

const mockUseParams = jest.requireMock('react-router-dom').useParams;

describe('useAvailableMapItems', () => {
  const mockRequest = jest.fn();
  const mockApiService = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    request: mockRequest,
  };

  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiServiceContext.Provider value={mockApiService as unknown as never}>
      {children}
    </ApiServiceContext.Provider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseParams.mockReturnValue({ mapId: 'map1' });
  });

  it('should return initial state while loading', async () => {
    let resolveRequest: (value: MapsModel) => void;
    const requestPromise = new Promise<MapsModel>((resolve) => {
      resolveRequest = resolve;
    });
    mockRequest.mockReturnValue(requestPromise);

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    expect(result.current.allMapsLoading).toBe(true);
    expect(result.current.mapImage).toBeNull();
    expect(result.current.availableLayers).toEqual([]);
    expect(result.current.availablePlots).toEqual([]);

    resolveRequest!({
      id: 'map1',
      name: 'Test Map',
    } as MapsModel);
    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });
  });

  it('should call API request on mount', async () => {
    mockRequest.mockResolvedValue({
      id: 'map1',
      name: 'Test Map',
    } as MapsModel);

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    expect(mockRequest).toHaveBeenCalledWith('maps/map1', 'GET');

    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });
  });

  it('should extract layers and plots when map is found', async () => {
    const mockMap: MapsModel = {
      id: 'map1',
      name: 'Test Map',
      map_image: 'https://example.com/image.png',
    } as MapsModel;

    mockRequest.mockResolvedValue(mockMap);

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });

    expect(mockRequest).toHaveBeenCalledWith('maps/map1', 'GET');
    expect(result.current.mapImage).toBe('https://example.com/image.png');
    expect(result.current.availableLayers).toBeDefined();
    expect(result.current.availablePlots).toBeDefined();
  });

  it('should set null image when map has no map_image', async () => {
    const mockMap: MapsModel = {
      id: 'map1',
      name: 'Test Map',
    } as MapsModel;

    mockRequest.mockResolvedValue(mockMap);

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });

    expect(result.current.mapImage).toBeNull();
  });

  it('should clear data when map API returns null', async () => {
    mockRequest.mockResolvedValue(null);

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });

    expect(result.current.mapImage).toBeNull();
    expect(result.current.availableLayers).toEqual([]);
    expect(result.current.availablePlots).toEqual([]);
  });

  it('should clear data when API request fails', async () => {
    mockRequest.mockRejectedValue(new Error('API Error'));

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });

    expect(result.current.mapImage).toBeNull();
    expect(result.current.availableLayers).toEqual([]);
    expect(result.current.availablePlots).toEqual([]);
  });

  it('should handle mapId being undefined', async () => {
    mockUseParams.mockReturnValue({ mapId: undefined });

    const { result } = renderHook(() => useAvailableMapItems(), { wrapper });

    expect(result.current.mapImage).toBeNull();
    expect(result.current.availableLayers).toEqual([]);
    expect(result.current.availablePlots).toEqual([]);
    expect(result.current.allMapsLoading).toBe(false);
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('should handle mapIdProp parameter', async () => {
    const mockMap: MapsModel = {
      id: 'customMap',
      name: 'Custom Map',
      map_image: 'https://example.com/custom.png',
    } as MapsModel;

    mockRequest.mockResolvedValue(mockMap);

    const { result } = renderHook(() => useAvailableMapItems('customMap'), { wrapper });

    await waitFor(() => {
      expect(result.current.allMapsLoading).toBe(false);
    });

    expect(mockRequest).toHaveBeenCalledWith('maps/customMap', 'GET');
    expect(result.current.mapImage).toBe('https://example.com/custom.png');
  });

  it('should handle mapIdProp null explicitly', async () => {
    mockUseParams.mockReturnValue({ mapId: 'map1' });

    const { result } = renderHook(() => useAvailableMapItems(null), { wrapper });

    expect(result.current.mapImage).toBeNull();
    expect(result.current.availableLayers).toEqual([]);
    expect(result.current.availablePlots).toEqual([]);
    expect(result.current.allMapsLoading).toBe(false);
    expect(mockRequest).not.toHaveBeenCalled();
  });
});
