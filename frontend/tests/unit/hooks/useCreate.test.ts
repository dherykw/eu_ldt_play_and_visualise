import { renderHook, act } from '@testing-library/react';
import { FetchApiService } from '../../../src/services/api';
import { CustomError } from '../../../src/services/api/IApiService';
import useCreate from '../../../src/hooks/useCreate';

const mockCreate = jest.fn();
const mockApiService = {
  create: mockCreate,
} as unknown as FetchApiService;

describe('useCreate', () => {
  const endpoint = 'test-resource';

  beforeEach(() => {
    mockCreate.mockClear();
  });

  it('should have initial state', () => {
    const { result } = renderHook(() => useCreate(mockApiService, endpoint));

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should call apiService.create with correct parameters and update state on success', async () => {
    const payload = { name: 'New Item' };
    const mockResponse = { id: 1, name: 'New Item' };

    mockCreate.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useCreate(mockApiService, endpoint));

    await act(async () => {
      await result.current.create(payload);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();

    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledWith(endpoint, payload);
    expect(result.current.data).toEqual(mockResponse);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should update state on error', async () => {
    const payload = { name: 'New Item' };
    const mockError = new CustomError('Failed to create', 'CREATE_ERROR');

    mockCreate.mockRejectedValue(mockError);

    const { result } = renderHook(() => useCreate(mockApiService, endpoint));

    await act(async () => {
      await result.current.create(payload);
    });

    expect(result.current.loading).toBe(false);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledWith(endpoint, payload);
    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toEqual(mockError);
  });
});
