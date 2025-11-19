// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act } from '@testing-library/react';
import { CustomError, IApiService } from '../../../src/services/api';
import { SseResourceManager, SseCallbacks } from '../../../src/services/api/sseResourceManager';
import { useSseResources } from '../../../src/hooks/useSseResources';

describe('useSseResources', () => {
  let mockApiService: jest.Mocked<IApiService>;
  let mockManager: jest.Mocked<SseResourceManager>;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn(),
    };
    mockManager = {
      startFetching: jest.fn(),
      abort: jest.fn(),
      close: jest.fn(),
    } as unknown as jest.Mocked<SseResourceManager>;
    jest
      .spyOn(SseResourceManager.prototype, 'startFetching')
      .mockImplementation(mockManager.startFetching);
    jest.spyOn(SseResourceManager.prototype, 'abort').mockImplementation(mockManager.abort);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('should return initial state when no apiService or resourceIds', () => {
    // @ts-expect-error Testing undefined apiService
    const { result, rerender } = renderHook(() => useSseResources(undefined, []));
    expect(result.current.resources).toEqual([]);
    expect(result.current.errors).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    rerender();
    expect(mockManager.startFetching).not.toHaveBeenCalled();
  });

  it('should call SseResourceManager.startFetching with correct ids', () => {
    const ids = ['a', 'b'];
    renderHook(() => useSseResources(mockApiService, ids));
    expect(mockManager.startFetching).toHaveBeenCalledWith(
      expect.arrayContaining(ids),
      expect.objectContaining({
        onData: expect.any(Function),
        onError: expect.any(Function),
        onComplete: expect.any(Function),
      }),
    );
  });

  it('should update resources on onData', () => {
    const ids = ['x'];
    let onData: SseCallbacks['onData'];
    (mockManager.startFetching as jest.Mock).mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const { result } = renderHook(() => useSseResources(mockApiService, ids));
    act(() => {
      onData({ id: 'x', data: { foo: 1 } });
    });
    expect(result.current.resources).toEqual([{ id: 'x', data: { foo: 1 } }]);
  });

  it('should update errors on onError', () => {
    const ids = ['y'];
    let onError: SseCallbacks['onError'];
    (mockManager.startFetching as jest.Mock).mockImplementation((_, callbacks: SseCallbacks) => {
      onError = callbacks.onError;
    });
    const { result } = renderHook(() => useSseResources(mockApiService, ids));
    act(() => {
      onError({ id: 'y', type: 'layer', error: new CustomError('fail', 'ERR') });
    });
    expect(result.current.errors[0].id).toBe('y');
    expect(result.current.errors[0].error).toBeInstanceOf(CustomError);
  });

  it('should update isLoading and remove id on onComplete', () => {
    const ids = ['z'];
    let onComplete: SseCallbacks['onComplete'];
    (mockManager.startFetching as jest.Mock).mockImplementation((_, callbacks: SseCallbacks) => {
      onComplete = callbacks.onComplete;
    });
    const { result } = renderHook(() => useSseResources(mockApiService, ids));
    expect(result.current.isLoading).toBe(true);
    act(() => {
      onComplete('z');
    });
    expect(result.current.isLoading).toBe(false);
  });

  it('should abort manager on unmount', () => {
    const ids = ['a'];
    const { unmount } = renderHook(() => useSseResources(mockApiService, ids));
    unmount();
    expect(mockManager.abort).toHaveBeenCalled();
  });

  it('should reset state when resourceIds change', () => {
    let onData: SseCallbacks['onData'];
    (mockManager.startFetching as jest.Mock).mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const { result, rerender } = renderHook(({ api, ids }) => useSseResources(api, ids), {
      initialProps: { api: mockApiService, ids: ['a'] },
    });
    act(() => {
      onData({ id: 'a', data: 1 });
    });
    expect(result.current.resources.length).toBe(1);
    rerender({ api: mockApiService, ids: ['b'] });
    expect(result.current.resources).toEqual([]);
    expect(result.current.errors).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });
});
