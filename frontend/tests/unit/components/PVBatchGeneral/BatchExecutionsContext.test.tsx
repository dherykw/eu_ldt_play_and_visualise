// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { act, renderHook } from '@testing-library/react';
import {
  BatchExecutionsProvider,
  useBatchExecutions,
} from '../../../../src/components/PVBatchGeneral/BatchExecutionsContext';

describe('BatchExecutionsContext', () => {
  it('throws an error when useBatchExecutions is used outside BatchExecutionsProvider', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useBatchExecutions())).toThrow(
      'useBatchExecutions must be used within a BatchExecutionsProvider',
    );
    consoleSpy.mockRestore();
  });

  it('provides initial selectedExecution as null', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });
    expect(result.current.selectedExecution).toBeNull();
  });

  it('provides setSelectedExecution function', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });
    expect(typeof result.current.setSelectedExecution).toBe('function');
  });

  it('updates selectedExecution when setSelectedExecution is called', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });

    act(() => {
      result.current.setSelectedExecution({ layerId: 'layer-1', executionId: 'exec-1' });
    });

    expect(result.current.selectedExecution).toEqual({
      layerId: 'layer-1',
      executionId: 'exec-1',
    });
  });

  it('can reset selectedExecution to null', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });

    act(() => {
      result.current.setSelectedExecution({ layerId: 'layer-1', executionId: 'exec-1' });
    });
    expect(result.current.selectedExecution).not.toBeNull();

    act(() => {
      result.current.setSelectedExecution(null);
    });
    expect(result.current.selectedExecution).toBeNull();
  });

  it('allows updating to a different execution', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });

    act(() => {
      result.current.setSelectedExecution({ layerId: 'layer-1', executionId: 'exec-1' });
    });
    expect(result.current.selectedExecution?.executionId).toBe('exec-1');

    act(() => {
      result.current.setSelectedExecution({ layerId: 'layer-1', executionId: 'exec-2' });
    });
    expect(result.current.selectedExecution?.executionId).toBe('exec-2');
  });

  it('provides initial isBatchLoading as false', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });
    expect(result.current.isBatchLoading).toBe(false);
  });

  it('provides setIsBatchLoading function', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });
    expect(typeof result.current.setIsBatchLoading).toBe('function');
  });

  it('updates isBatchLoading when setIsBatchLoading is called', () => {
    const { result } = renderHook(() => useBatchExecutions(), {
      wrapper: BatchExecutionsProvider,
    });

    act(() => {
      result.current.setIsBatchLoading(true);
    });
    expect(result.current.isBatchLoading).toBe(true);

    act(() => {
      result.current.setIsBatchLoading(false);
    });
    expect(result.current.isBatchLoading).toBe(false);
  });
});
