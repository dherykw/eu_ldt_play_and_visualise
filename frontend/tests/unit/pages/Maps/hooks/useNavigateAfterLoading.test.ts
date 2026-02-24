// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 */
import { renderHook } from '@testing-library/react';
import { NavigateFunction } from 'react-router-dom';
import { APP_ROUTES } from '../../../../../src/config/routes.const';
import { CRUD_STATE as CS, CrudStateType } from '../../../../../src/crud/crudReducer';
import { useNavigateAfterLoading } from '../../../../../src/pages/Maps/hooks/useNavigateAfterLoading';

interface HookParams {
  status: CrudStateType;
  isLoadingList: boolean;
  navigateAfterSaveRef: { current: boolean };
  setListTrigger: (trigger: number) => void;
  navigate: NavigateFunction;
}

describe('useNavigateAfterLoading', () => {
  const mockSetListTrigger = jest.fn();
  const mockNavigate = jest.fn() as unknown as NavigateFunction;
  let navigateAfterSaveRef: { current: boolean };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Date, 'now').mockReturnValue(1234567890);
    navigateAfterSaveRef = { current: false };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should not trigger any action when status is not LOADING', () => {
    renderHook(() =>
      useNavigateAfterLoading({
        status: CS.IDLE,
        isLoadingList: true,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      }),
    );

    expect(mockSetListTrigger).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should not trigger any action when isLoadingList is false', () => {
    renderHook(() =>
      useNavigateAfterLoading({
        status: CS.LOADING,
        isLoadingList: false,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      }),
    );

    expect(mockSetListTrigger).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should call setListTrigger when status is LOADING and isLoadingList is true', () => {
    renderHook(() =>
      useNavigateAfterLoading({
        status: CS.LOADING,
        isLoadingList: true,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      }),
    );

    expect(mockSetListTrigger).toHaveBeenCalledTimes(1);
    expect(mockSetListTrigger).toHaveBeenCalledWith(1234567890);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should navigate and reset ref when all conditions are met', () => {
    navigateAfterSaveRef.current = true;

    renderHook(() =>
      useNavigateAfterLoading({
        status: CS.LOADING,
        isLoadingList: true,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      }),
    );

    expect(mockSetListTrigger).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(APP_ROUTES.MAPS_VISUALISATION);
    expect(navigateAfterSaveRef.current).toBe(false);
  });

  it('should not navigate when navigateAfterSaveRef.current is false', () => {
    navigateAfterSaveRef.current = false;

    renderHook(() =>
      useNavigateAfterLoading({
        status: CS.LOADING,
        isLoadingList: true,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      }),
    );

    expect(mockSetListTrigger).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(navigateAfterSaveRef.current).toBe(false);
  });

  it('should update behavior when dependencies change', () => {
    const { rerender } = renderHook<void, HookParams>((props) => useNavigateAfterLoading(props), {
      initialProps: {
        status: CS.IDLE,
        isLoadingList: false,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      },
    });

    expect(mockSetListTrigger).not.toHaveBeenCalled();

    // Change status to LOADING and isLoadingList to true
    rerender({
      status: CS.LOADING,
      isLoadingList: true,
      navigateAfterSaveRef,
      setListTrigger: mockSetListTrigger,
      navigate: mockNavigate,
    });

    expect(mockSetListTrigger).toHaveBeenCalledTimes(1);
    expect(mockSetListTrigger).toHaveBeenCalledWith(1234567890);
  });

  it('should handle ref mutation during hook execution', () => {
    navigateAfterSaveRef.current = true;

    const { rerender } = renderHook<void, HookParams>((props) => useNavigateAfterLoading(props), {
      initialProps: {
        status: CS.LOADING,
        isLoadingList: true,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      },
    });

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(navigateAfterSaveRef.current).toBe(false);

    // Rerender with same props - should not navigate again since ref is now false
    rerender({
      status: CS.LOADING,
      isLoadingList: true,
      navigateAfterSaveRef,
      setListTrigger: mockSetListTrigger,
      navigate: mockNavigate,
    });

    expect(mockNavigate).toHaveBeenCalledTimes(1); // Still 1, not called again
  });

  it('should call setListTrigger with different timestamp on each trigger', () => {
    const timestamps = [1111111111, 2222222222];
    let callCount = 0;
    jest.spyOn(Date, 'now').mockImplementation(() => timestamps[callCount++]);

    const { rerender } = renderHook<void, HookParams>((props) => useNavigateAfterLoading(props), {
      initialProps: {
        status: CS.LOADING,
        isLoadingList: true,
        navigateAfterSaveRef,
        setListTrigger: mockSetListTrigger,
        navigate: mockNavigate,
      },
    });

    expect(mockSetListTrigger).toHaveBeenCalledWith(1111111111);

    // Force re-render by changing status and back
    rerender({
      status: CS.IDLE,
      isLoadingList: true,
      navigateAfterSaveRef,
      setListTrigger: mockSetListTrigger,
      navigate: mockNavigate,
    });

    rerender({
      status: CS.LOADING,
      isLoadingList: true,
      navigateAfterSaveRef,
      setListTrigger: mockSetListTrigger,
      navigate: mockNavigate,
    });

    expect(mockSetListTrigger).toHaveBeenCalledWith(2222222222);
    expect(mockSetListTrigger).toHaveBeenCalledTimes(2);
  });
});
