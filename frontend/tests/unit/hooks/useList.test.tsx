// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { renderHook } from '@testing-library/react';
import { act } from 'react';
import useList from '../../../src/hooks/useList';
import { CustomError } from '../../../src/services/api/IApiService';
import { FetchApiService } from '../../../src/services/api';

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
});
