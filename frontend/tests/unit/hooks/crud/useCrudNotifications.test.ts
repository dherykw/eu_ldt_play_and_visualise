// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act } from '@testing-library/react';
import type { TFunction } from 'i18next';
import { useCrudNotifications } from '../../../../src/hooks/crud/useCrudNotifications';
import { CRUD_STATE as CS } from '../../../../src/crud/crudReducer';

describe('useCrudNotifications', () => {
  const mockT: TFunction = ((key: string) => key) as TFunction;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return empty snackbars initially', () => {
    const { result } = renderHook(() =>
      useCrudNotifications({
        status: CS.IDLE,
        domainKey: 'test',
        t: mockT,
      }),
    );

    expect(result.current.activeSnackbars).toEqual([]);
    expect(result.current.formattedLoadError).toBe('');
  });

  it('should generate success snackbar when success notification is set', () => {
    const { result } = renderHook(() =>
      useCrudNotifications({
        status: CS.LIST_VIEW,
        domainKey: 'test',
        t: mockT,
      }),
    );

    act(() => {
      result.current.setSuccessNotification({
        message: 'Created successfully',
        severity: 'success',
      });
    });

    expect(result.current.activeSnackbars).toHaveLength(1);
    expect(result.current.activeSnackbars[0]).toMatchObject({
      message: 'Created successfully',
      severity: 'success',
    });
  });

  it('should generate error snackbar when operation error is set', () => {
    const { result } = renderHook(() =>
      useCrudNotifications({
        status: CS.NEW_ERROR,
        domainKey: 'domains.users',
        t: mockT,
      }),
    );

    act(() => {
      result.current.setOperationError(new Error('API error'));
    });

    expect(result.current.activeSnackbars).toHaveLength(1);
    expect(result.current.activeSnackbars[0]).toMatchObject({
      severity: 'error',
      message: 'domains.users.mutate_error',
    });
  });

  it('should generate error snackbar when list fetch error is set', () => {
    const { result } = renderHook(() =>
      useCrudNotifications({
        status: CS.LOAD_ERROR,
        domainKey: 'domains.reports',
        t: mockT,
      }),
    );

    act(() => {
      result.current.setListFetchError(new Error('Network error'));
    });

    expect(result.current.activeSnackbars).toHaveLength(1);
    expect(result.current.activeSnackbars[0].severity).toBe('error');
    expect(result.current.formattedLoadError).toBe('domains.reports.load_error');
  });
});
