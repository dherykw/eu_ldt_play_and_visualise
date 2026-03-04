// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import useServerAutocomplete from '../../../src/hooks/useServerAutocomplete';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import { IApiService } from '../../../src/services/api/IApiService';
import { IFilterOperator } from '../../../src/config/interfaces';

interface MockItem {
  id: number;
  name: string;
}

describe('useServerAutocomplete', () => {
  let mockApiService: jest.Mocked<IApiService>;

  beforeEach(() => {
    mockApiService = {
      getAll: jest.fn(),
    } as unknown as jest.Mocked<IApiService>;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllTimers();
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiServiceContext.Provider value={mockApiService}>{children}</ApiServiceContext.Provider>
  );

  it('should load initial data on mount with empty query', async () => {
    const mockData: MockItem[] = [
      { id: 1, name: 'Item 1' },
      { id: 2, name: 'Item 2' },
    ];

    mockApiService.getAll.mockResolvedValueOnce({
      data: mockData,
      pagination: {
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    });

    const { result } = renderHook(
      () =>
        useServerAutocomplete<MockItem>({
          resourceName: 'items',
          filterField: 'name',
          pageSize: 10,
        }),
      { wrapper },
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.options).toEqual(mockData);
    expect(result.current.error).toBeNull();
    expect(mockApiService.getAll).toHaveBeenCalledWith('items', {
      filters: [],
      page: 1,
      pageSize: 10,
      select: true,
    });
  });

  it('should perform debounced search with query and update options', async () => {
    jest.useFakeTimers();

    const initialData: MockItem[] = [
      { id: 1, name: 'Item 1' },
      { id: 2, name: 'Item 2' },
    ];

    const searchData: MockItem[] = [{ id: 1, name: 'Item 1' }];

    mockApiService.getAll
      .mockResolvedValueOnce({
        data: initialData,
        pagination: { total: 2, page: 1, pageSize: 10, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        data: searchData,
        pagination: { total: 1, page: 1, pageSize: 10, totalPages: 1 },
      });

    const { result } = renderHook(
      () =>
        useServerAutocomplete<MockItem>({
          resourceName: 'items',
          filterField: 'name',
          pageSize: 10,
          debounceMs: 300,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.search('Item 1');
    });

    act(() => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.options).toEqual(searchData);
    expect(mockApiService.getAll).toHaveBeenCalledWith('items', {
      filters: [
        {
          field: 'name',
          op: IFilterOperator.LK,
          value: 'Item 1',
        },
      ],
      page: 1,
      pageSize: 10,
      select: true,
    });

    jest.useRealTimers();
  });

  it('should reset options, error and loading state', async () => {
    const mockData: MockItem[] = [{ id: 1, name: 'Item 1' }];

    mockApiService.getAll.mockResolvedValueOnce({
      data: mockData,
      pagination: {
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    });

    const { result } = renderHook(
      () =>
        useServerAutocomplete<MockItem>({
          resourceName: 'items',
          filterField: 'name',
          pageSize: 10,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.options).toEqual(mockData);

    act(() => {
      result.current.reset();
    });

    expect(result.current.options).toEqual([]);
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('should handle API errors and set error state', async () => {
    const errorMessage = 'Failed to fetch items';
    mockApiService.getAll.mockRejectedValueOnce(new Error(errorMessage));

    const { result } = renderHook(
      () =>
        useServerAutocomplete<MockItem>({
          resourceName: 'items',
          filterField: 'name',
          pageSize: 10,
        }),
      { wrapper },
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe(`Error: ${errorMessage}`);
    expect(result.current.options).toEqual([]);
    expect(mockApiService.getAll).toHaveBeenCalledWith('items', {
      filters: [],
      page: 1,
      pageSize: 10,
      select: true,
    });
  });

  it('should cancel previous debounced search when called multiple times', async () => {
    jest.useFakeTimers();

    mockApiService.getAll.mockResolvedValue({
      data: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 },
    });

    const { result } = renderHook(
      () =>
        useServerAutocomplete<MockItem>({
          resourceName: 'items',
          debounceMs: 300,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.search('first');
      result.current.search('second');
    });

    act(() => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mockApiService.getAll).toHaveBeenCalledTimes(2);

    jest.useRealTimers();
  });

  it('should handle non-paginated array response', async () => {
    const mockData: MockItem[] = [
      { id: 1, name: 'Item 1' },
      { id: 2, name: 'Item 2' },
    ];

    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce(mockData);

    const { result } = renderHook(
      () =>
        useServerAutocomplete<MockItem>({
          resourceName: 'items',
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.options).toEqual(mockData);
    expect(result.current.error).toBeNull();
  });
});
