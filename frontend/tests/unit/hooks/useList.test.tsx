import '@testing-library/jest-dom';
import { renderHook } from '@testing-library/react';
import { act } from 'react';
import useList from '../../../src/hooks/useList';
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
    const mockError = new Error('Failed to fetch data');
    (mockApiService.getAll as jest.Mock).mockRejectedValue(mockError);

    const { result } = renderHook(() => useList<MockDataType>(mockApiService, 'datasources'));

    await act(async () => {
      await result.current.getAll('datasources');
    });

    expect(result.current.data).toEqual([]);
    expect(result.current.loading).toBe(false);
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
});
