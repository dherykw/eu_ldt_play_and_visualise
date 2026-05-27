// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, renderHook } from '@testing-library/react';
import { LayerBid, useSseResources } from '../../../src/hooks/useSseResources';
import { SseCallbacks, SseResourceManager } from '../../../src/services/api/sseResourceManager';

describe('useSseResources', () => {
  let mockManager: {
    startFetching: jest.Mock;
    abort: jest.Mock;
    close: jest.Mock;
    updateResourceBid: jest.Mock;
  };

  beforeEach(() => {
    mockManager = {
      startFetching: jest.fn(),
      abort: jest.fn(),
      close: jest.fn(),
      updateResourceBid: jest.fn(),
    };
  });

  it('should return initial state when no resourceIds', () => {
    const manager = mockManager as unknown as SseResourceManager;
    const args: [SseResourceManager, string[]] = [manager, []];
    const { result } = renderHook(() => useSseResources(...args));
    expect(result.current.resources).toEqual([]);
    expect(result.current.errors).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(mockManager.startFetching).not.toHaveBeenCalled();
    expect(mockManager.abort).toHaveBeenCalled();
  });

  it('should call SseResourceManager.startFetching with correct ids', () => {
    const ids = ['a', 'b'];
    const manager = mockManager as unknown as SseResourceManager;
    renderHook(() => useSseResources(manager, ids));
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
    let onData: SseCallbacks['onData'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const manager = mockManager as unknown as SseResourceManager;
    const { result } = renderHook(() => useSseResources(manager, ids));
    act(() => {
      onData({ id: 'x', data: { foo: 1 } });
    });
    expect(result.current.resources).toEqual([{ id: 'x', data: { foo: 1 } }]);
  });

  it('should update existing resource on onData', () => {
    const ids = ['x'];
    let onData: SseCallbacks['onData'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const manager = mockManager as unknown as SseResourceManager;
    const { result } = renderHook(() => useSseResources(manager, ids));
    act(() => {
      onData({ id: 'x', data: { foo: 1 } });
    });
    expect(result.current.resources).toEqual([{ id: 'x', data: { foo: 1 } }]);
    act(() => {
      onData({ id: 'x', data: { foo: 2 } });
    });
    expect(result.current.resources).toEqual([{ id: 'x', data: { foo: 2 } }]);
    expect(result.current.resources.length).toBe(1);
  });

  it('should return early when all ids already fetched', () => {
    const manager = mockManager as unknown as SseResourceManager;
    const { rerender } = renderHook(({ ids }) => useSseResources(manager, ids), {
      initialProps: { ids: ['a', 'b'] },
    });
    expect(mockManager.startFetching).toHaveBeenCalledTimes(1);
    expect(mockManager.startFetching).toHaveBeenCalledWith(['a', 'b'], expect.any(Object));

    rerender({ ids: ['a'] });

    expect(mockManager.startFetching).toHaveBeenCalledTimes(1);
  });

  it('should update errors on onError', () => {
    const ids = ['y'];
    let onError: SseCallbacks['onError'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onError = callbacks.onError;
    });
    const manager = mockManager as unknown as SseResourceManager;
    const { result } = renderHook(() => useSseResources(manager, ids));
    act(() => {
      onError({
        id: 'y',
        type: 'layer',
        error: { message: 'fail', code: 'ERR', name: 'CustomError', category: 'other' as const },
      });
    });
    expect(result.current.errors[0].id).toBe('y');
    expect(result.current.errors[0].error).toBeDefined();
  });

  it('should update isLoading and remove id on onComplete', () => {
    const ids = ['z'];
    let onComplete: SseCallbacks['onComplete'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onComplete = callbacks.onComplete;
    });
    const manager = mockManager as unknown as SseResourceManager;
    const { result } = renderHook(() => useSseResources(manager, ids));
    expect(result.current.isLoading).toBe(true);
    act(() => {
      onComplete('z');
    });
    expect(result.current.isLoading).toBe(false);
  });

  it('should abort manager on unmount', () => {
    const ids = ['a'];
    const manager = mockManager as unknown as SseResourceManager;
    const { unmount } = renderHook(() => useSseResources(manager, ids));
    unmount();
    expect(mockManager.abort).toHaveBeenCalled();
  });

  it('should reset state when resourceIds change', () => {
    let onData: SseCallbacks['onData'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const { result, rerender } = renderHook(({ manager, ids }) => useSseResources(manager, ids), {
      initialProps: { manager: mockManager as unknown as SseResourceManager, ids: ['a'] },
    });
    act(() => {
      onData({ id: 'a', data: 1 });
    });
    expect(result.current.resources.length).toBe(1);
    rerender({ manager: mockManager as unknown as SseResourceManager, ids: ['b'] });
    expect(result.current.resources).toEqual([{ id: 'a', data: 1 }]);
    expect(result.current.errors).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });

  it('should call updateResourceBid when bid changes for existing resources', () => {
    const ids = ['a', 'b'];
    let onData: SseCallbacks['onData'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const manager = mockManager as unknown as SseResourceManager;
    const bid1: LayerBid = { layerId: 'a', executionId: 'bid-1' };
    const { result, rerender } = renderHook(
      ({ manager, ids, bid }) => useSseResources(manager, ids, bid),
      {
        initialProps: { manager, ids, bid: bid1 as LayerBid | undefined },
      },
    );
    expect(mockManager.startFetching).toHaveBeenCalledTimes(2);
    // ids without bid ('b') are fetched without executionId
    expect(mockManager.startFetching).toHaveBeenCalledWith(['b'], expect.any(Object));
    // ids with bid ('a' matching bid.layerId) are fetched with executionId
    expect(mockManager.startFetching).toHaveBeenCalledWith(['a'], expect.any(Object), 'bid-1');
    expect(mockManager.updateResourceBid).not.toHaveBeenCalled();

    act(() => {
      onData({ id: 'a', data: { value: 100 } });
      onData({ id: 'b', data: { value: 200 } });
    });
    expect(result.current.resources).toEqual([
      { id: 'a', data: { value: 100 } },
      { id: 'b', data: { value: 200 } },
    ]);

    const bid2: LayerBid = { layerId: 'a', executionId: 'bid-2' };
    rerender({ manager, ids, bid: bid2 });

    expect(mockManager.updateResourceBid).toHaveBeenCalledTimes(1);
    expect(mockManager.updateResourceBid).toHaveBeenCalledWith('a', 'bid-2');

    act(() => {
      onData({ id: 'a', data: { value: 300 } });
      onData({ id: 'b', data: { value: 400 } });
    });
    expect(result.current.resources).toEqual([
      { id: 'a', data: { value: 300 } },
      { id: 'b', data: { value: 400 } },
    ]);
  });

  it('should separate ids with and without bid when starting fetch', () => {
    const ids = ['target-layer', 'other-layer'];
    const manager = mockManager as unknown as SseResourceManager;
    const bid: LayerBid = { layerId: 'target-layer', executionId: 'exec-123' };
    renderHook(() => useSseResources(manager, ids, bid));

    // Should be called twice: once for non-bid ids, once for bid ids
    expect(mockManager.startFetching).toHaveBeenCalledTimes(2);
    expect(mockManager.startFetching).toHaveBeenCalledWith(['other-layer'], expect.any(Object));
    expect(mockManager.startFetching).toHaveBeenCalledWith(
      ['target-layer'],
      expect.any(Object),
      'exec-123',
    );
  });

  it('should not call updateResourceBid when bid does not match any existing resource', () => {
    const ids = ['a'];
    let onData: SseCallbacks['onData'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const manager = mockManager as unknown as SseResourceManager;
    const { rerender } = renderHook(({ manager, ids, bid }) => useSseResources(manager, ids, bid), {
      initialProps: { manager, ids, bid: undefined as LayerBid | undefined },
    });

    act(() => {
      onData({ id: 'a', data: { val: 1 } });
    });

    // Change bid to a non-existing layerId
    const newBid: LayerBid = { layerId: 'non-existing', executionId: 'exec-1' };
    rerender({ manager, ids, bid: newBid });

    expect(mockManager.updateResourceBid).not.toHaveBeenCalled();
  });

  it('should fetch all ids without bid when bid is undefined', () => {
    const ids = ['a', 'b', 'c'];
    const manager = mockManager as unknown as SseResourceManager;
    renderHook(() => useSseResources(manager, ids, undefined));

    expect(mockManager.startFetching).toHaveBeenCalledTimes(1);
    expect(mockManager.startFetching).toHaveBeenCalledWith(
      expect.arrayContaining(['a', 'b', 'c']),
      expect.any(Object),
    );
  });
});
