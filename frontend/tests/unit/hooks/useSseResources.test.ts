// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, renderHook } from '@testing-library/react';
import { LayerBids, useSseResources } from '../../../src/hooks/useSseResources';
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
    const bids1: LayerBids = { a: 'bid-1' };
    const { result, rerender } = renderHook(
      ({ manager, ids, bids }) => useSseResources(manager, ids, bids),
      {
        initialProps: { manager, ids, bids: bids1 as LayerBids | undefined },
      },
    );
    expect(mockManager.startFetching).toHaveBeenCalledTimes(2);
    // ids without bid ('b') are fetched without executionId
    expect(mockManager.startFetching).toHaveBeenCalledWith(['b'], expect.any(Object));
    // ids with bid ('a' matching bids key) are fetched with executionId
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

    const bids2: LayerBids = { a: 'bid-2' };
    rerender({ manager, ids, bids: bids2 });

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
    const bids: LayerBids = { 'target-layer': 'exec-123' };
    renderHook(() => useSseResources(manager, ids, bids));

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
    const { rerender } = renderHook(
      ({ manager, ids, bids }) => useSseResources(manager, ids, bids),
      {
        initialProps: { manager, ids, bids: undefined as LayerBids | undefined },
      },
    );

    act(() => {
      onData({ id: 'a', data: { val: 1 } });
    });

    // Change bids to a non-existing layerId
    const newBids: LayerBids = { 'non-existing': 'exec-1' };
    rerender({ manager, ids, bids: newBids });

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

  it('should handle multiple bids for different layers simultaneously', () => {
    const ids = ['layer-a', 'layer-b', 'layer-c'];
    const manager = mockManager as unknown as SseResourceManager;
    const bids: LayerBids = { 'layer-a': 'exec-1', 'layer-b': 'exec-2' };
    renderHook(() => useSseResources(manager, ids, bids));

    // layer-c has no bid, layers a and b have bids
    expect(mockManager.startFetching).toHaveBeenCalledWith(['layer-c'], expect.any(Object));
    // Each layer with a different executionId gets its own startFetching call
    expect(mockManager.startFetching).toHaveBeenCalledWith(
      ['layer-a'],
      expect.any(Object),
      'exec-1',
    );
    expect(mockManager.startFetching).toHaveBeenCalledWith(
      ['layer-b'],
      expect.any(Object),
      'exec-2',
    );
  });

  it('should group layers with same executionId in a single startFetching call', () => {
    const ids = ['layer-a', 'layer-b', 'layer-c'];
    const manager = mockManager as unknown as SseResourceManager;
    // Both layer-a and layer-b share the same executionId
    const bids: LayerBids = { 'layer-a': 'shared-exec', 'layer-b': 'shared-exec' };
    renderHook(() => useSseResources(manager, ids, bids));

    // layer-c without bid
    expect(mockManager.startFetching).toHaveBeenCalledWith(['layer-c'], expect.any(Object));
    // layers a and b grouped together with same executionId
    expect(mockManager.startFetching).toHaveBeenCalledWith(
      expect.arrayContaining(['layer-a', 'layer-b']),
      expect.any(Object),
      'shared-exec',
    );
    // Total: 2 calls (one for no-bid, one for shared bid)
    expect(mockManager.startFetching).toHaveBeenCalledTimes(2);
  });

  it('should call updateResourceBid for multiple existing resources when bids change', () => {
    const ids = ['layer-a', 'layer-b'];
    let onData: SseCallbacks['onData'] = () => {};
    mockManager.startFetching.mockImplementation((_, callbacks: SseCallbacks) => {
      onData = callbacks.onData;
    });
    const manager = mockManager as unknown as SseResourceManager;

    // Start without bids
    const { rerender } = renderHook(
      ({ manager, ids, bids }) => useSseResources(manager, ids, bids),
      {
        initialProps: { manager, ids, bids: undefined as LayerBids | undefined },
      },
    );

    act(() => {
      onData({ id: 'layer-a', data: 'data-a' });
      onData({ id: 'layer-b', data: 'data-b' });
    });

    // Now set bids for both layers
    const bids: LayerBids = { 'layer-a': 'exec-1', 'layer-b': 'exec-2' };
    rerender({ manager, ids, bids });

    expect(mockManager.updateResourceBid).toHaveBeenCalledTimes(2);
    expect(mockManager.updateResourceBid).toHaveBeenCalledWith('layer-a', 'exec-1');
    expect(mockManager.updateResourceBid).toHaveBeenCalledWith('layer-b', 'exec-2');
  });
});
