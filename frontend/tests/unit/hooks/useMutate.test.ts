// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act } from '@testing-library/react';
import { FetchApiService } from '../../../src/services/api';
import { CustomError } from '../../../src/services/api/IApiService';
import useMutate from '../../../src/hooks/useMutate';

interface TestPayload {
  name: string;
}

interface TestResponse {
  id: string;
  name: string;
}

// Mock FetchApiService
const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockDelete = jest.fn();

const apiSvc = {
  // Shortened mockApiService to apiSvc
  create: mockCreate,
  update: mockUpdate,
  delete: mockDelete,
} as unknown as FetchApiService;

describe('useMutate', () => {
  const ep = 'test-endpoint'; // Shortened endpoint to ep

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Test for create operation
  it('should handle create operation successfully', async () => {
    const payload = { name: 'New Item' };
    const mockResponse = { id: '1', name: 'New Item' };
    mockCreate.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useMutate<TestPayload, TestResponse>(apiSvc, ep));

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    await act(async () => {
      await result.current.create(payload);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual(mockResponse);
    expect(result.current.error).toBeNull();
    expect(mockCreate).toHaveBeenCalledWith(ep, payload);
  });

  it('should handle create operation error', async () => {
    const payload = { name: 'New Item' };
    const mockError = new Error('Failed to create');
    mockCreate.mockRejectedValue(mockError);

    const { result } = renderHook(() => useMutate<TestPayload, TestResponse>(apiSvc, ep));

    await act(async () => {
      await result.current.create(payload);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error?.message).toBe('Failed to create');
    expect(result.current.error?.code).toBe('MUTATION_ERROR');
  });

  // Test for update operation
  it('should handle update operation successfully', async () => {
    const id = '1';
    const payload = { name: 'Updated Item' };
    const mockResponse = { id: '1', name: 'Updated Item' };
    mockUpdate.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useMutate<TestPayload, TestResponse>(apiSvc, ep));

    await act(async () => {
      await result.current.update(id, payload);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual(mockResponse);
    expect(result.current.error).toBeNull();
    expect(mockUpdate).toHaveBeenCalledWith(ep, id, payload);
  });

  it('should handle update operation error', async () => {
    const id = '1';
    const payload = { name: 'Updated Item' };
    const mockError = new Error('Failed to update');
    mockUpdate.mockRejectedValue(mockError);

    const { result } = renderHook(() => useMutate<TestPayload, TestResponse>(apiSvc, ep));

    await act(async () => {
      await result.current.update(id, payload);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error?.message).toBe('Failed to update');
    expect(result.current.error?.code).toBe('MUTATION_ERROR');
  });

  // Test for remove operation
  it('should handle remove operation successfully', async () => {
    const id = '1';
    mockDelete.mockResolvedValue(undefined); // Delete typically returns void

    const { result } = renderHook(() => useMutate<string, null>(apiSvc, ep));

    await act(async () => {
      await result.current.remove(id);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull(); // Data should be null after successful delete
    expect(result.current.error).toBeNull();
    expect(mockDelete).toHaveBeenCalledWith(ep, id);
  });

  it('should handle remove operation error', async () => {
    const id = '1';
    const mockError = new Error('Failed to delete');
    mockDelete.mockRejectedValue(mockError);

    const { result } = renderHook(() => useMutate<string, null>(apiSvc, ep));

    await act(async () => {
      await result.current.remove(id);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error?.message).toBe('Failed to delete');
    expect(result.current.error?.code).toBe('MUTATION_ERROR');
  });
});
