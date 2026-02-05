// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook } from '@testing-library/react';
import {
  useMutationCompletion,
  UseMutationCompletionParams,
} from '../../../src/hooks/useMutationCompletion';
import { CRUD_STATE as CS } from '../../../src/crud/crudReducer';

interface TestModel {
  id: string;
  name: string;
}

interface TestFormData {
  name: string;
}

describe('useMutationCompletion', () => {
  const mockDispatch = jest.fn();
  const mockSetSuccessNotification = jest.fn();
  const mockSetOperationError = jest.fn();

  const defaultParams: UseMutationCompletionParams<TestModel, TestFormData> = {
    isMutating: false,
    status: CS.IDLE,
    mutateLoading: false,
    mutateError: null,
    dispatch: mockDispatch,
    setSuccessNotification: mockSetSuccessNotification,
    setOperationError: mockSetOperationError,
    prevLoadingRef: { current: undefined },
    mutationTriggeredRef: { current: false },
    lastProcessedErrorRef: { current: null },
    successMessages: {
      create: 'Created successfully',
      edit: 'Updated successfully',
      delete: 'Deleted successfully',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should not trigger any action when not mutating', () => {
    renderHook(() => useMutationCompletion(defaultParams));

    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockSetSuccessNotification).not.toHaveBeenCalled();
    expect(mockSetOperationError).not.toHaveBeenCalled();
  });

  it('should handle successful create operation', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_SUCCESS', operation: 'create' });
    expect(mockSetSuccessNotification).toHaveBeenCalledWith({
      message: 'Created successfully',
      severity: 'success',
    });
    expect(mockSetOperationError).not.toHaveBeenCalled();
    expect(params.mutationTriggeredRef.current).toBe(false);
  });

  it('should handle successful edit operation', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_EDIT,
      mutateLoading: false,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_SUCCESS', operation: 'edit' });
    expect(mockSetSuccessNotification).toHaveBeenCalledWith({
      message: 'Updated successfully',
      severity: 'success',
    });
    expect(mockSetOperationError).not.toHaveBeenCalled();
  });

  it('should handle successful delete operation', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.DELETING,
      mutateLoading: false,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_SUCCESS', operation: 'delete' });
    expect(mockSetSuccessNotification).toHaveBeenCalledWith({
      message: 'Deleted successfully',
      severity: 'success',
    });
  });

  it('should handle create error', () => {
    const error = new Error('Create failed');
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      mutateError: error,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
      lastProcessedErrorRef: { current: null },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_ERROR', operation: 'create' });
    expect(mockSetOperationError).toHaveBeenCalledWith(error);
    expect(params.lastProcessedErrorRef.current).toBe(error);
    expect(mockSetSuccessNotification).not.toHaveBeenCalled();
  });

  it('should handle edit error', () => {
    const error = new Error('Update failed');
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_EDIT,
      mutateLoading: false,
      mutateError: error,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
      lastProcessedErrorRef: { current: null },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_ERROR', operation: 'edit' });
    expect(mockSetOperationError).toHaveBeenCalledWith(error);
    expect(params.lastProcessedErrorRef.current).toBe(error);
  });

  it('should handle delete error', () => {
    const error = new Error('Delete failed');
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.DELETING,
      mutateLoading: false,
      mutateError: error,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
      lastProcessedErrorRef: { current: null },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_ERROR', operation: 'delete' });
    expect(mockSetOperationError).toHaveBeenCalledWith(error);
    expect(params.lastProcessedErrorRef.current).toBe(error);
  });

  it('should not process same error twice', () => {
    const error = new Error('Create failed');
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      mutateError: error,
      prevLoadingRef: { current: false },
      mutationTriggeredRef: { current: true },
      lastProcessedErrorRef: { current: error },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockSetOperationError).not.toHaveBeenCalled();
  });

  it('should trigger on loading finished', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_SUCCESS', operation: 'create' });
    expect(mockSetSuccessNotification).toHaveBeenCalled();
  });

  it('should trigger on new error while mutating', () => {
    const error = new Error('Mutation error');
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      mutateError: error,
      prevLoadingRef: { current: false },
      mutationTriggeredRef: { current: true },
      lastProcessedErrorRef: { current: null },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_ERROR', operation: 'create' });
    expect(mockSetOperationError).toHaveBeenCalledWith(error);
  });

  it('should not trigger when loading is still in progress', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: true,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('should update prevLoadingRef on every render', () => {
    const params = {
      ...defaultParams,
      mutateLoading: true,
      prevLoadingRef: { current: false },
    };

    renderHook(() => useMutationCompletion(params));

    expect(params.prevLoadingRef.current).toBe(true);
  });

  it('should handle status with no operation', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.IDLE,
      mutateLoading: false,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockSetSuccessNotification).not.toHaveBeenCalled();
    expect(mockSetOperationError).not.toHaveBeenCalled();
    expect(params.mutationTriggeredRef.current).toBe(false);
  });

  it('should dispatch action and show notification on success', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_SUCCESS', operation: 'create' });
    expect(mockSetSuccessNotification).toHaveBeenCalledWith({
      message: 'Created successfully',
      severity: 'success',
    });
    expect(mockSetOperationError).not.toHaveBeenCalled();
  });

  it('should handle error state transition', () => {
    const error = new Error('Operation failed');
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.NEW_ERROR,
      mutateLoading: false,
      mutateError: error,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
      lastProcessedErrorRef: { current: null },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_ERROR', operation: 'create' });
    expect(mockSetOperationError).toHaveBeenCalledWith(error);
    expect(mockSetSuccessNotification).not.toHaveBeenCalled();
  });

  it('should handle error during save', () => {
    const error = new Error('Operation failed');
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      mutateError: error,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
      lastProcessedErrorRef: { current: null },
    };

    renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_ERROR', operation: 'create' });
    expect(mockSetOperationError).toHaveBeenCalledWith(error);
    expect(params.lastProcessedErrorRef.current).toBe(error);
    expect(mockSetSuccessNotification).not.toHaveBeenCalled();
  });

  it('should reset mutationTriggeredRef after processing', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: false,
      prevLoadingRef: { current: true },
      mutationTriggeredRef: { current: true },
    };

    renderHook(() => useMutationCompletion(params));

    expect(params.mutationTriggeredRef.current).toBe(false);
  });

  it('should handle transition from loading to not loading', () => {
    const params = {
      ...defaultParams,
      isMutating: true,
      status: CS.SAVING_NEW,
      mutateLoading: true,
      prevLoadingRef: { current: undefined },
      mutationTriggeredRef: { current: true },
    };

    const { rerender } = renderHook(() => useMutationCompletion(params));

    expect(mockDispatch).not.toHaveBeenCalled();
    expect(params.prevLoadingRef.current).toBe(true);

    params.mutateLoading = false;

    rerender();

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'OP_SUCCESS', operation: 'create' });
    expect(params.prevLoadingRef.current).toBe(false);
  });
});
