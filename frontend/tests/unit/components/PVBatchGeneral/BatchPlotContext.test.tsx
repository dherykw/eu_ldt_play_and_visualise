// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { act, renderHook } from '@testing-library/react';
import {
  BatchPlotProvider,
  useBatchPlot,
} from '../../../../src/components/PVBatchGeneral/BatchPlotContext';

describe('BatchPlotContext', () => {
  it('throws an error when useBatchPlot is used outside BatchPlotProvider', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useBatchPlot())).toThrow(
      'useBatchPlot must be used within a BatchPlotProvider',
    );
    consoleSpy.mockRestore();
  });

  it('provides initial plotExecutions as empty array', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });
    expect(result.current.plotExecutions).toEqual([]);
  });

  it('provides setPlotExecution function', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });
    expect(typeof result.current.setPlotExecution).toBe('function');
  });

  it('provides removePlotExecution function', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });
    expect(typeof result.current.removePlotExecution).toBe('function');
  });

  it('adds a new plot execution when setPlotExecution is called', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });

    act(() => {
      result.current.setPlotExecution('plot-1', 'exec-1');
    });

    expect(result.current.plotExecutions).toEqual([{ plotId: 'plot-1', executionId: 'exec-1' }]);
  });

  it('updates an existing plot execution when setPlotExecution is called with the same plotId', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });

    act(() => {
      result.current.setPlotExecution('plot-1', 'exec-1');
    });
    act(() => {
      result.current.setPlotExecution('plot-1', 'exec-2');
    });

    expect(result.current.plotExecutions).toHaveLength(1);
    expect(result.current.plotExecutions[0]).toEqual({ plotId: 'plot-1', executionId: 'exec-2' });
  });

  it('adds multiple plot executions independently', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });

    act(() => {
      result.current.setPlotExecution('plot-1', 'exec-1');
    });
    act(() => {
      result.current.setPlotExecution('plot-2', 'exec-2');
    });

    expect(result.current.plotExecutions).toHaveLength(2);
    expect(result.current.plotExecutions).toContainEqual({
      plotId: 'plot-1',
      executionId: 'exec-1',
    });
    expect(result.current.plotExecutions).toContainEqual({
      plotId: 'plot-2',
      executionId: 'exec-2',
    });
  });

  it('removes a plot execution when removePlotExecution is called', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });

    act(() => {
      result.current.setPlotExecution('plot-1', 'exec-1');
    });
    act(() => {
      result.current.removePlotExecution('plot-1');
    });

    expect(result.current.plotExecutions).toEqual([]);
  });

  it('does not fail when removePlotExecution is called for a non-existent plotId', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });

    act(() => {
      result.current.setPlotExecution('plot-1', 'exec-1');
    });
    act(() => {
      result.current.removePlotExecution('plot-9999');
    });

    expect(result.current.plotExecutions).toHaveLength(1);
  });

  it('only removes the matching plotId when multiple executions exist', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });

    act(() => {
      result.current.setPlotExecution('plot-1', 'exec-1');
    });
    act(() => {
      result.current.setPlotExecution('plot-2', 'exec-2');
    });
    act(() => {
      result.current.removePlotExecution('plot-1');
    });

    expect(result.current.plotExecutions).toEqual([{ plotId: 'plot-2', executionId: 'exec-2' }]);
  });

  it('does not modify plotExecutions when removePlotExecution is called on empty list', () => {
    const { result } = renderHook(() => useBatchPlot(), { wrapper: BatchPlotProvider });

    act(() => {
      result.current.removePlotExecution('plot-1');
    });

    expect(result.current.plotExecutions).toEqual([]);
  });
});
