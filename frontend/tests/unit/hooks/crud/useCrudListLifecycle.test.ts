// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook } from '@testing-library/react';
import { useCrudListLifecycle } from '../../../../src/hooks/crud/useCrudListLifecycle';
import { CRUD_STATE as CS, CRUD_ACTION_TYPE as CAT } from '../../../../src/crud/crudReducer';

describe('useCrudListLifecycle', () => {
  const mockDispatch = jest.fn();
  const mockSetListTrigger = jest.fn();
  const mockSetListFetchError = jest.fn();

  const defaultParams = {
    status: CS.IDLE as typeof CS.IDLE,
    shouldLoadList: false,
    listData: null,
    listLoading: false,
    listError: null,
    currentFilters: [],
    dispatch: mockDispatch,
    setListTrigger: mockSetListTrigger,
    setListFetchError: mockSetListFetchError,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should trigger list load when status is LOADING and shouldLoadList is true', () => {
    renderHook(() =>
      useCrudListLifecycle({
        ...defaultParams,
        status: CS.LOADING,
        shouldLoadList: true,
      }),
    );

    expect(mockSetListTrigger).toHaveBeenCalledWith(expect.any(Number));
  });

  it('should navigate using recordLoader when status is LOADING and shouldLoadList is true', () => {
    const mockNavigate = jest.fn();
    const recordLoader = {
      navigate: mockNavigate,
      breadcrumbPath: '/test/path',
    };

    renderHook(() =>
      useCrudListLifecycle({
        ...defaultParams,
        status: CS.LOADING,
        shouldLoadList: true,
        recordLoader,
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith('/test/path');
  });

  it('should dispatch LOAD_OK when list data arrives successfully', () => {
    renderHook(() =>
      useCrudListLifecycle({
        ...defaultParams,
        status: CS.LOADING,
        listLoading: false,
        listError: null,
        listData: [],
      }),
    );

    expect(mockDispatch).toHaveBeenCalledWith({
      type: CAT.LOAD_OK,
      payload: [],
    });
  });

  it('should set list fetch error when listError is present and no recordLoader', () => {
    const error = new Error('Network error');

    renderHook(() =>
      useCrudListLifecycle({
        ...defaultParams,
        listError: error,
      }),
    );

    expect(mockSetListFetchError).toHaveBeenCalledWith(error);
  });

  it('should dispatch LOAD_REQ when status is DEL_ERROR', () => {
    renderHook(() =>
      useCrudListLifecycle({
        ...defaultParams,
        status: CS.DEL_ERROR,
      }),
    );

    expect(mockDispatch).toHaveBeenCalledWith({ type: CAT.LOAD_REQ });
  });

  it('should trigger list load when filters change', () => {
    const { rerender } = renderHook(
      ({ filters }) =>
        useCrudListLifecycle({
          ...defaultParams,
          currentFilters: filters,
        }),
      {
        initialProps: { filters: [{ key: 'value' }] },
      },
    );

    mockSetListTrigger.mockClear();

    rerender({ filters: [{ key: 'newValue' }] });

    expect(mockSetListTrigger).toHaveBeenCalledWith(expect.any(Number));
  });
});
