// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook } from '@testing-library/react';
import { useCrudHandlersFactory } from '../../../../src/hooks/crud/useCrudHandlersFactory';
import { CRUD_ACTION_TYPE as CAT } from '../../../../src/crud/crudReducer';

interface TestModel {
  id: string;
  name: string;
}

interface TestFormData {
  name: string;
}

interface TestFilter {
  key: string;
}

describe('useCrudHandlersFactory', () => {
  const mockDispatch = jest.fn();
  const mockSetCurrentFilters = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create handleFiltersChange that updates filters', () => {
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    const filters: TestFilter[] = [{ key: 'value1' }, { key: 'value2' }];
    result.current.handleFiltersChange(filters);

    expect(mockSetCurrentFilters).toHaveBeenCalledWith(filters);
  });

  it('should create handleNew that dispatches NEW_FORM_REQ', () => {
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    result.current.handleNew();

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.NEW_FORM_REQ });
  });

  it('should create handleSave that dispatches SAVE_NEW_REQ when no current item', () => {
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    const formData: TestFormData = { name: 'New Item' };
    result.current.handleSave(formData);

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.FORM_UPDATE, payload: formData });
    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.SAVE_NEW_REQ });
  });

  it('should create handleSave that dispatches SAVE_EDIT_REQ when current item exists', () => {
    const current: TestModel = { id: '123', name: 'Existing Item' };
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    const formData: TestFormData = { name: 'Updated Item' };
    result.current.handleSave(formData);

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.FORM_UPDATE, payload: formData });
    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.SAVE_EDIT_REQ });
  });

  it('should create handleFormChange that dispatches FORM_UPDATE', () => {
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    const formData: TestFormData = { name: 'Changed' };
    result.current.handleFormChange(formData);

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.FORM_UPDATE, payload: formData });
  });

  it('should create handleClosePanel that dispatches FORM_CLOSE', () => {
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    result.current.handleClosePanel();

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.FORM_CLOSE, reload: false });
  });

  it('should create handleConfirmRemove that dispatches DELETE_REQ', () => {
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    result.current.handleConfirmRemove();

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.DELETE_REQ });
  });

  it('should create handleCancelRemove that dispatches DELETE_CONFIRM_CANCEL', () => {
    const { result } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    result.current.handleCancelRemove();

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.DELETE_CONFIRM_CANCEL });
  });

  it('should return stable handler functions', () => {
    const { result, rerender } = renderHook(() =>
      useCrudHandlersFactory<TestModel, TestFormData, TestFilter>({
        dispatch: mockDispatch,
        current: undefined,
        setCurrentFilters: mockSetCurrentFilters,
      }),
    );

    const firstHandlers = result.current;
    rerender();
    const secondHandlers = result.current;

    expect(firstHandlers.handleNew).toBe(secondHandlers.handleNew);
    expect(firstHandlers.handleFormChange).toBe(secondHandlers.handleFormChange);
    expect(firstHandlers.handleClosePanel).toBe(secondHandlers.handleClosePanel);
    expect(firstHandlers.handleConfirmRemove).toBe(secondHandlers.handleConfirmRemove);
    expect(firstHandlers.handleCancelRemove).toBe(secondHandlers.handleCancelRemove);
    expect(firstHandlers.handleFiltersChange).toBe(secondHandlers.handleFiltersChange);
  });
});
