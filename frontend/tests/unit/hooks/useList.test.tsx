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
    (mockApiService.getAll as jest.Mock).mockResolvedValue({ data: mockData });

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
});
