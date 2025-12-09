// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { renderHook } from '@testing-library/react';
import useSelectedMapItems from '../../../src/hooks/useSelectedMapItems';
import { LayerItem } from '../../../src/models/reports.model';

describe('useSelectedMapItems', () => {
  it('should return empty array when watchedIds is undefined', () => {
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];

    const { result } = renderHook(() => useSelectedMapItems(undefined, availableItems));

    expect(result.current).toEqual([]);
  });

  it('should return empty array when watchedIds is empty', () => {
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];

    const { result } = renderHook(() => useSelectedMapItems([], availableItems));

    expect(result.current).toEqual([]);
  });

  it('should return empty array when availableItems is empty', () => {
    const watchedIds = ['1', '2'];

    const { result } = renderHook(() => useSelectedMapItems(watchedIds, []));

    expect(result.current).toEqual([]);
  });

  it('should return selected items matching watchedIds', () => {
    const watchedIds = ['1', '3'];
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
      { id: '3', name: 'Layer 3' },
    ];

    const { result } = renderHook(() => useSelectedMapItems(watchedIds, availableItems));

    expect(result.current).toEqual([
      { id: '1', name: 'Layer 1' },
      { id: '3', name: 'Layer 3' },
    ]);
  });

  it('should filter out non-existent items', () => {
    const watchedIds = ['1', '999', '2'];
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];

    const { result } = renderHook(() => useSelectedMapItems(watchedIds, availableItems));

    expect(result.current).toEqual([
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ]);
  });

  it('should return items in the order of watchedIds', () => {
    const watchedIds = ['3', '1', '2'];
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
      { id: '3', name: 'Layer 3' },
    ];

    const { result } = renderHook(() => useSelectedMapItems(watchedIds, availableItems));

    expect(result.current).toEqual([
      { id: '3', name: 'Layer 3' },
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ]);
  });

  it('should return empty array when all watchedIds are invalid', () => {
    const watchedIds = ['999', '888'];
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];

    const { result } = renderHook(() => useSelectedMapItems(watchedIds, availableItems));

    expect(result.current).toEqual([]);
  });

  it('should handle duplicate watchedIds', () => {
    const watchedIds = ['1', '2', '1'];
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];

    const { result } = renderHook(() => useSelectedMapItems(watchedIds, availableItems));

    expect(result.current).toEqual([
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
      { id: '1', name: 'Layer 1' },
    ]);
  });

  it('should handle single item selection', () => {
    const watchedIds = ['2'];
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
      { id: '3', name: 'Layer 3' },
    ];

    const { result } = renderHook(() => useSelectedMapItems(watchedIds, availableItems));

    expect(result.current).toEqual([{ id: '2', name: 'Layer 2' }]);
  });

  it('should memoize result when inputs do not change', () => {
    const watchedIds = ['1', '2'];
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];

    const { result, rerender } = renderHook(({ ids, items }) => useSelectedMapItems(ids, items), {
      initialProps: { ids: watchedIds, items: availableItems },
    });

    const firstResult = result.current;

    rerender({ ids: watchedIds, items: availableItems });

    expect(result.current).toBe(firstResult);
  });

  it('should recalculate when watchedIds change', () => {
    const availableItems: LayerItem[] = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
      { id: '3', name: 'Layer 3' },
    ];

    const { result, rerender } = renderHook(({ ids, items }) => useSelectedMapItems(ids, items), {
      initialProps: { ids: ['1'], items: availableItems },
    });

    expect(result.current).toEqual([{ id: '1', name: 'Layer 1' }]);

    rerender({ ids: ['2', '3'], items: availableItems });

    expect(result.current).toEqual([
      { id: '2', name: 'Layer 2' },
      { id: '3', name: 'Layer 3' },
    ]);
  });

  it('should recalculate when availableItems change', () => {
    const watchedIds = ['1', '2'];

    const { result, rerender } = renderHook(({ ids, items }) => useSelectedMapItems(ids, items), {
      initialProps: {
        ids: watchedIds,
        items: [
          { id: '1', name: 'Layer 1' },
          { id: '2', name: 'Layer 2' },
        ],
      },
    });

    expect(result.current).toEqual([
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ]);

    rerender({
      ids: watchedIds,
      items: [
        { id: '1', name: 'Updated Layer 1' },
        { id: '2', name: 'Updated Layer 2' },
      ],
    });

    expect(result.current).toEqual([
      { id: '1', name: 'Updated Layer 1' },
      { id: '2', name: 'Updated Layer 2' },
    ]);
  });
});
