// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { FetchApiService } from '../../../src/services/api';
import { CustomError } from '../../../src/services/api/IApiService';
import useApiCall from '../../../src/hooks/useApiCall';

describe('useApiCall', () => {
  let apiService: FetchApiService;

  beforeEach(() => {
    apiService = new FetchApiService('http://localhost:3000/api');
    jest.spyOn(apiService, 'request').mockResolvedValue({});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return initial state correctly', () => {
    const { result } = renderHook(() => useApiCall(apiService));

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should set loading to true during API call and false after completion', async () => {
    const { result } = renderHook(() => useApiCall(apiService));

    act(() => {
      result.current.makeCall('test-resource', 'GET');
    });

    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
  });

  it('should set data on successful API call', async () => {
    const mockData = { id: 1, name: 'Test Data' };
    jest.spyOn(apiService, 'request').mockResolvedValueOnce(mockData);

    const { result } = renderHook(() => useApiCall(apiService));

    await act(async () => {
      await result.current.makeCall('test-resource', 'GET');
    });

    expect(result.current.data).toEqual(mockData);
    expect(result.current.error).toBeNull();
  });

  it('should set error on failed API call', async () => {
    const mockError = new CustomError('Network Error', 'NETWORK_ERROR');
    jest.spyOn(apiService, 'request').mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useApiCall(apiService));

    await act(async () => {
      await result.current.makeCall('test-resource', 'GET');
    });

    expect(result.current.error).toEqual(mockError);
    expect(result.current.data).toBeNull();
  });

  it('should set error on API call with !response.ok', async () => {
    const mockError = new CustomError('Bad Request', 'API_CALL_ERROR');
    jest.spyOn(apiService, 'request').mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useApiCall(apiService));

    await act(async () => {
      await result.current.makeCall('test-resource', 'POST');
    });

    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error).toEqual(mockError);
    expect(result.current.data).toBeNull();
  });

  it('should reset error and data on new call', async () => {
    const mockError = new CustomError('Network Error', 'NETWORK_ERROR');
    jest.spyOn(apiService, 'request').mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useApiCall(apiService));

    await act(async () => {
      await result.current.makeCall('test-resource', 'GET');
    });

    expect(result.current.error).toEqual(mockError);

    const mockData = { id: 2, name: 'New Data' };
    jest.spyOn(apiService, 'request').mockResolvedValueOnce(mockData);

    await act(async () => {
      await result.current.makeCall('another-resource', 'POST');
    });

    expect(result.current.data).toEqual(mockData);
    expect(result.current.error).toBeNull();
  });

  it('should handle unknown errors gracefully', async () => {
    jest.spyOn(apiService, 'request').mockRejectedValueOnce(new Error('Something unexpected'));

    const { result } = renderHook(() => useApiCall(apiService));

    await act(async () => {
      await result.current.makeCall('test-resource', 'GET');
    });

    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error?.message).toBe('Something unexpected');
    expect(result.current.error?.code).toBe('API_CALL_ERROR');
  });

  it('should call apiService.request with correct arguments', async () => {
    const { result } = renderHook(() => useApiCall(apiService));
    const resourceName = 'users';
    const method = 'PUT';
    const options: RequestInit = { body: JSON.stringify({ name: 'John Doe' }) };

    await act(async () => {
      await result.current.makeCall(resourceName, method, options);
    });

    expect(apiService.request).toHaveBeenCalledWith(resourceName, method, options);
  });

  it('should handle non-Error rejection with default message', async () => {
    jest.spyOn(apiService, 'request').mockRejectedValueOnce('Just a string error');

    const { result } = renderHook(() => useApiCall(apiService));

    await act(async () => {
      await result.current.makeCall('test-resource', 'GET');
    });

    expect(result.current.error).toBeInstanceOf(CustomError);
    expect(result.current.error?.message).toBe('An unknown error occurred');
    expect(result.current.error?.code).toBe('UNKNOWN_ERROR');
  });
});
