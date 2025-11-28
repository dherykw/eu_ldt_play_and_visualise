// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { renderHook, act } from '@testing-library/react';
import { useCrudState } from '../../../src/hooks/useCrudState';
import { IFilter, IFilterOperator } from '../../../src/config/interfaces';

describe('useCrudState', () => {
  it('should initialize with correct default values', () => {
    const { result } = renderHook(() => useCrudState());

    expect(result.current.currentFilters).toEqual([]);
    expect(result.current.showFilters).toBe(false);
    expect(result.current.successNotification).toBeNull();
    expect(result.current.operationError).toBeNull();
    expect(result.current.listFetchError).toBeNull();
    expect(result.current.activeSnackbars).toEqual([]);
    expect(result.current.prevMutateHookLoading.current).toBeUndefined();
    expect(result.current.mutationTriggeredRef.current).toBe(false);
  });

  it('should update currentFilters', () => {
    const { result } = renderHook(() => useCrudState());

    const filters: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'test' },
      { field: 'status', op: IFilterOperator.EQ, value: 'active' },
    ];

    act(() => {
      result.current.setCurrentFilters(filters);
    });

    expect(result.current.currentFilters).toEqual(filters);
  });

  it('should toggle showFilters', () => {
    const { result } = renderHook(() => useCrudState());

    expect(result.current.showFilters).toBe(false);

    act(() => {
      result.current.setShowFilters(true);
    });

    expect(result.current.showFilters).toBe(true);

    act(() => {
      result.current.setShowFilters((prev) => !prev);
    });

    expect(result.current.showFilters).toBe(false);
  });

  it('should update successNotification', () => {
    const { result } = renderHook(() => useCrudState());

    const notification = {
      message: 'Operation successful',
      severity: 'success' as const,
    };

    act(() => {
      result.current.setSuccessNotification(notification);
    });

    expect(result.current.successNotification).toEqual(notification);

    act(() => {
      result.current.setSuccessNotification(null);
    });

    expect(result.current.successNotification).toBeNull();
  });

  it('should update operationError', () => {
    const { result } = renderHook(() => useCrudState());

    const error = { code: '500', message: 'Server error' };

    act(() => {
      result.current.setOperationError(error);
    });

    expect(result.current.operationError).toEqual(error);

    act(() => {
      result.current.setOperationError(null);
    });

    expect(result.current.operationError).toBeNull();
  });

  it('should update listFetchError', () => {
    const { result } = renderHook(() => useCrudState());

    const error = { code: '404', message: 'Not found' };

    act(() => {
      result.current.setListFetchError(error);
    });

    expect(result.current.listFetchError).toEqual(error);

    act(() => {
      result.current.setListFetchError(null);
    });

    expect(result.current.listFetchError).toBeNull();
  });

  it('should update activeSnackbars', () => {
    const { result } = renderHook(() => useCrudState());

    const snackbars = [
      { id: '1', message: 'Success', severity: 'success' as const },
      { id: '2', message: 'Error', severity: 'error' as const },
    ];

    act(() => {
      result.current.setActiveSnackbars(snackbars);
    });

    expect(result.current.activeSnackbars).toEqual(snackbars);

    act(() => {
      result.current.setActiveSnackbars((prev) => [
        ...prev,
        { id: '3', message: 'Info', severity: 'info' as const },
      ]);
    });

    expect(result.current.activeSnackbars).toHaveLength(3);
  });

  it('should allow mutation of prevMutateHookLoading ref', () => {
    const { result } = renderHook(() => useCrudState());

    expect(result.current.prevMutateHookLoading.current).toBeUndefined();

    act(() => {
      result.current.prevMutateHookLoading.current = true;
    });

    expect(result.current.prevMutateHookLoading.current).toBe(true);

    act(() => {
      result.current.prevMutateHookLoading.current = false;
    });

    expect(result.current.prevMutateHookLoading.current).toBe(false);
  });

  it('should allow mutation of mutationTriggeredRef', () => {
    const { result } = renderHook(() => useCrudState());

    expect(result.current.mutationTriggeredRef.current).toBe(false);

    act(() => {
      result.current.mutationTriggeredRef.current = true;
    });

    expect(result.current.mutationTriggeredRef.current).toBe(true);

    act(() => {
      result.current.mutationTriggeredRef.current = false;
    });

    expect(result.current.mutationTriggeredRef.current).toBe(false);
  });

  it('should maintain independent state between multiple hook instances', () => {
    const { result: result1 } = renderHook(() => useCrudState());
    const { result: result2 } = renderHook(() => useCrudState());

    act(() => {
      result1.current.setShowFilters(true);
      result2.current.setShowFilters(false);
    });

    expect(result1.current.showFilters).toBe(true);
    expect(result2.current.showFilters).toBe(false);
  });

  it('should handle complex filter updates', () => {
    const { result } = renderHook(() => useCrudState());

    const filter1: IFilter = { field: 'name', op: IFilterOperator.LK, value: 'test' };
    const filter2: IFilter = { field: 'status', op: IFilterOperator.EQ, value: 'active' };

    act(() => {
      result.current.setCurrentFilters([filter1]);
    });

    expect(result.current.currentFilters).toHaveLength(1);

    act(() => {
      result.current.setCurrentFilters((prev) => [...prev, filter2]);
    });

    expect(result.current.currentFilters).toHaveLength(2);
    expect(result.current.currentFilters).toEqual([filter1, filter2]);

    act(() => {
      result.current.setCurrentFilters([]);
    });

    expect(result.current.currentFilters).toEqual([]);
  });
});
