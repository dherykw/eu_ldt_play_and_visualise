// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import useList from '../../../src/hooks/useList';
import { CustomError } from '../../../src/services/api/IApiService';
import { FetchApiService } from '../../../src/services/api';
import { IFilterOperator } from '../../../src/config/interfaces';

// Mock the FetchApiService
jest.mock('../../../src/services/api');

interface MockDataType {
  id: number;
  name: string;
}

describe('useList Hook', () => {
  const mockApiService = new FetchApiService('https://mocked-api.com');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch data successfully', async () => {
    const mockData: MockDataType[] = [{ id: 1, name: 'Test' }];
    (mockApiService.getAll as jest.Mock).mockResolvedValue(mockData);

    const { result } = renderHook(() => useList<MockDataType>(mockApiService, 'testResource'));

    await act(async () => {
      await result.current.getAll('testResource');
    });

    expect(result.current.data).toEqual(mockData);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
  });

  it('should handle errors when fetching data', async () => {
    const mockError = new CustomError('Failed to fetch data', 'FETCH_ERROR');
    (mockApiService.getAll as jest.Mock).mockRejectedValue(new Error(mockError.message));

    const { result } = renderHook(() => useList<MockDataType>(mockApiService, 'datasources'));

    await act(async () => {
      await result.current.getAll('datasources');
    });

    expect(result.current.data).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error).toEqual(mockError);
  });

  it('should handle non-Error objects when fetching data', async () => {
    const mockNonError = 'Something went wrong!';
    (mockApiService.getAll as jest.Mock).mockRejectedValue(mockNonError);

    const { result } = renderHook(() => useList<MockDataType>(mockApiService, 'datasources'));

    await act(async () => {
      await result.current.getAll('datasources');
    });

    expect(result.current.data).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error?.message).toBe('An unknown error occurred');
    expect(result.current.error?.code).toBe('UNKNOWN_ERROR');
  });

  it('should set loading state correctly', async () => {
    (mockApiService.getAll as jest.Mock).mockResolvedValue({ data: [] });

    const { result } = renderHook(() => useList<MockDataType>(mockApiService, 'testResource'));

    expect(result.current.loading).toBe(true);

    await act(async () => {
      await result.current.getAll('testResource');
    });

    expect(result.current.loading).toBe(false);
  });

  it('should not execute the query if the trigger does not change', async () => {
    const mockData: MockDataType[] = [{ id: 1, name: 'Test' }];
    (mockApiService.getAll as jest.Mock).mockResolvedValue({ data: mockData });

    const { result, rerender } = renderHook(
      (props) => useList<MockDataType>(mockApiService, 'testResource', undefined, props),
      { initialProps: { trigger: 1 } },
    );

    await act(async () => {
      await result.current.getAll('testResource');
    });

    expect(mockApiService.getAll).toHaveBeenCalledTimes(1);

    rerender({ trigger: 1 });

    expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
  });

  it('should execute the query when the trigger changes', async () => {
    const mockData: MockDataType[] = [{ id: 1, name: 'Test' }];
    (mockApiService.getAll as jest.Mock).mockResolvedValue(mockData);

    const { result } = renderHook(() => {
      const hookArgs = {
        apiService: mockApiService,
        endpoint: 'testResource',
        params: undefined,
        props: { trigger: 0 },
      };
      return useList<MockDataType>(
        hookArgs.apiService,
        hookArgs.endpoint,
        hookArgs.params,
        hookArgs.props,
      );
    });

    // At this point, getAll should not have been called by useEffect due to initial trigger value
    expect(mockApiService.getAll).toHaveBeenCalledTimes(0);

    await act(async () => {
      result.current.setTrigger(1); // Change the trigger
    });

    // Now, useEffect should have been triggered and called getAll
    await act(async () => {
      // Wait for the async operation inside useEffect to complete
      await Promise.resolve();
    });

    expect(mockApiService.getAll).toHaveBeenCalledTimes(1); // Expect one call after trigger change
    expect(result.current.data).toEqual(mockData);
  });

  describe('Server-Side Pagination', () => {
    const TOTAL_ITEMS = 50;
    const DEFAULT_PAGE_SIZE = 10;
    const LARGE_PAGE_SIZE = 20;

    const generateItems = (start: number, count: number) => {
      return Array.from({ length: count }, (_, i) => ({
        id: start + i,
        name: `Item ${start + i}`,
      }));
    };

    const createPaginatedResponse = (
      data: MockDataType[],
      page: number,
      pageSize: number,
      total: number,
    ) => ({
      data,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });

    it('should return paginated response when enableServerPagination is true', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateItems(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );
      (mockApiService.getAll as jest.Mock).mockResolvedValue(mockPaginatedResponse);

      const { result } = renderHook(() =>
        useList<MockDataType>(mockApiService, 'municipalities', undefined, {
          enableServerPagination: true,
          initialPage: 1,
          initialPageSize: DEFAULT_PAGE_SIZE,
        }),
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.data).toEqual(mockPaginatedResponse.data);
      expect(result.current.pagination).toEqual(mockPaginatedResponse.pagination);
      expect(result.current.handlePageChange).toBeDefined();
      expect(result.current.handlePageSizeChange).toBeDefined();
      expect(result.current.currentPage).toBe(1);
      expect(result.current.currentPageSize).toBe(DEFAULT_PAGE_SIZE);
    });

    it('should include page and pageSize in request params', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateItems(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );
      (mockApiService.getAll as jest.Mock).mockResolvedValue(mockPaginatedResponse);

      const { result } = renderHook(() =>
        useList<MockDataType>(mockApiService, 'municipalities', undefined, {
          enableServerPagination: true,
          initialPage: 1,
          initialPageSize: DEFAULT_PAGE_SIZE,
        }),
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(mockApiService.getAll).toHaveBeenCalledWith('municipalities', {
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    });

    it('should handle page change correctly', async () => {
      const page1Response = createPaginatedResponse(
        generateItems(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );
      const page2Response = createPaginatedResponse(
        generateItems(11, DEFAULT_PAGE_SIZE),
        2,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );

      (mockApiService.getAll as jest.Mock).mockImplementation((_endpoint, params) => {
        if (params?.page === 1) return Promise.resolve(page1Response);
        if (params?.page === 2) return Promise.resolve(page2Response);
        return Promise.reject(new Error(`Unexpected page: ${params?.page}`));
      });

      const { result } = renderHook(() =>
        useList<MockDataType>(mockApiService, 'municipalities', undefined, {
          enableServerPagination: true,
          initialPage: 1,
          initialPageSize: DEFAULT_PAGE_SIZE,
        }),
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.currentPage).toBe(1);
      expect(result.current.data).toEqual(page1Response.data);

      await act(async () => {
        result.current.handlePageChange?.(2);
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.currentPage).toBe(2);
      expect(result.current.data).toEqual(page2Response.data);
      expect(mockApiService.getAll).toHaveBeenCalledWith('municipalities', {
        page: 2,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    });

    it('should handle page size change and reset to page 1', async () => {
      const page1Size10Response = createPaginatedResponse(
        generateItems(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );
      const page1Size20Response = createPaginatedResponse(
        generateItems(1, LARGE_PAGE_SIZE),
        1,
        LARGE_PAGE_SIZE,
        TOTAL_ITEMS,
      );

      (mockApiService.getAll as jest.Mock).mockImplementation((_endpoint, params) => {
        if (params?.pageSize === DEFAULT_PAGE_SIZE) return Promise.resolve(page1Size10Response);
        if (params?.pageSize === LARGE_PAGE_SIZE) return Promise.resolve(page1Size20Response);
        return Promise.reject(new Error(`Unexpected pageSize: ${params?.pageSize}`));
      });

      const { result } = renderHook(() =>
        useList<MockDataType>(mockApiService, 'municipalities', undefined, {
          enableServerPagination: true,
          initialPage: 1,
          initialPageSize: DEFAULT_PAGE_SIZE,
        }),
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.currentPageSize).toBe(DEFAULT_PAGE_SIZE);

      await act(async () => {
        result.current.handlePageSizeChange?.(LARGE_PAGE_SIZE);
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.currentPage).toBe(1);
      expect(result.current.currentPageSize).toBe(LARGE_PAGE_SIZE);
      expect(mockApiService.getAll).toHaveBeenCalledWith('municipalities', {
        page: 1,
        pageSize: LARGE_PAGE_SIZE,
      });
    });

    it('should combine filters with pagination params', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateItems(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        25,
      );
      (mockApiService.getAll as jest.Mock).mockResolvedValue(mockPaginatedResponse);

      const filters = [{ field: 'name', op: IFilterOperator.LK, value: 'test' }];

      const { result } = renderHook(() =>
        useList<MockDataType>(
          mockApiService,
          'municipalities',
          { filters },
          {
            enableServerPagination: true,
            initialPage: 1,
            initialPageSize: DEFAULT_PAGE_SIZE,
          },
        ),
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(mockApiService.getAll).toHaveBeenCalledWith('municipalities', {
        filters,
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    });

    it('should detect paginated response and set pagination state', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateItems(11, DEFAULT_PAGE_SIZE),
        2,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );
      (mockApiService.getAll as jest.Mock).mockResolvedValue(mockPaginatedResponse);

      const { result } = renderHook(() =>
        useList<MockDataType>(mockApiService, 'municipalities', undefined, {
          enableServerPagination: true,
          initialPage: 2,
          initialPageSize: DEFAULT_PAGE_SIZE,
        }),
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.pagination).toEqual({
        total: TOTAL_ITEMS,
        page: 2,
        pageSize: DEFAULT_PAGE_SIZE,
        totalPages: 5,
      });
    });

    it('should return pagination handlers undefined when enableServerPagination is false', async () => {
      const mockData = generateItems(1, 5);
      (mockApiService.getAll as jest.Mock).mockResolvedValue(mockData);

      const { result } = renderHook(() =>
        useList<MockDataType>(mockApiService, 'items', undefined, {
          enableServerPagination: false,
        }),
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.data).toEqual(mockData);
      expect(result.current.pagination).toBeUndefined();
      expect(result.current.handlePageChange).toBeUndefined();
      expect(result.current.handlePageSizeChange).toBeUndefined();
    });

    it('should reset page to 1 when params change with server pagination enabled', async () => {
      const mockPaginatedResponse1 = createPaginatedResponse(
        generateItems(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );
      const mockPaginatedResponse2 = createPaginatedResponse(
        generateItems(11, DEFAULT_PAGE_SIZE),
        2,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );
      const mockPaginatedResponse3 = createPaginatedResponse(
        generateItems(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        25,
      );

      const initialFilters = [{ field: 'status', op: IFilterOperator.EQ, value: 'active' }];
      const updatedFilters = [{ field: 'status', op: IFilterOperator.EQ, value: 'inactive' }];

      (mockApiService.getAll as jest.Mock).mockImplementation((_endpoint, params) => {
        if (params?.page === 1 && params?.filters?.[0]?.value === 'active') {
          return Promise.resolve(mockPaginatedResponse1);
        }
        if (params?.page === 2 && params?.filters?.[0]?.value === 'active') {
          return Promise.resolve(mockPaginatedResponse2);
        }
        if (params?.page === 1 && params?.filters?.[0]?.value === 'inactive') {
          return Promise.resolve(mockPaginatedResponse3);
        }
        return Promise.reject(new Error(`Unexpected params: ${JSON.stringify(params)}`));
      });

      const { result, rerender } = renderHook(
        ({ filters }) =>
          useList<MockDataType>(
            mockApiService,
            'municipalities',
            { filters },
            {
              enableServerPagination: true,
              initialPage: 1,
              initialPageSize: DEFAULT_PAGE_SIZE,
            },
          ),
        { initialProps: { filters: initialFilters } },
      );

      await act(async () => {
        result.current.setTrigger(Date.now());
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.currentPage).toBe(1);

      await act(async () => {
        result.current.handlePageChange?.(2);
      });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.currentPage).toBe(2);

      rerender({ filters: updatedFilters });

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.currentPage).toBe(1);
      expect(mockApiService.getAll).toHaveBeenLastCalledWith('municipalities', {
        filters: updatedFilters,
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    });
  });
});
