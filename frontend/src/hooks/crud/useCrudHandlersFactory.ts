// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useCallback } from 'react';
import { CRUD_ACTION_TYPE as CAT } from '../../crud/crudReducer';
import type { CrudHandlers, UseCrudHandlersFactoryParams } from './types';

export function useCrudHandlersFactory<TModel extends { id: string }, TFormData, TFilter = unknown>(
  params: UseCrudHandlersFactoryParams<TModel, TFormData, TFilter>,
): CrudHandlers<TFormData, TFilter> {
  const { dispatch, current, setCurrentFilters } = params;

  const handleFiltersChange = useCallback(
    (filters: TFilter[]): void => {
      setCurrentFilters(filters);
    },
    [setCurrentFilters],
  );

  const handleNew = useCallback((): void => {
    dispatch({ type: CAT.NEW_FORM_REQ });
  }, [dispatch]);

  const handleSave = useCallback(
    (formData: TFormData): void => {
      dispatch({ type: CAT.FORM_UPDATE, payload: formData });
      if (current?.id) {
        dispatch({ type: CAT.SAVE_EDIT_REQ });
      } else {
        dispatch({ type: CAT.SAVE_NEW_REQ });
      }
    },
    [dispatch, current],
  );

  const handleFormChange = useCallback(
    (formData: TFormData): void => {
      dispatch({ type: CAT.FORM_UPDATE, payload: formData });
    },
    [dispatch],
  );

  const handleClosePanel = useCallback((): void => {
    dispatch({ type: CAT.FORM_CLOSE, reload: false });
  }, [dispatch]);

  const handleConfirmRemove = useCallback((): void => {
    dispatch({ type: CAT.DELETE_REQ });
  }, [dispatch]);

  const handleCancelRemove = useCallback((): void => {
    dispatch({ type: CAT.DELETE_CONFIRM_CANCEL });
  }, [dispatch]);

  return {
    handleFiltersChange,
    handleNew,
    handleSave,
    handleFormChange,
    handleClosePanel,
    handleConfirmRemove,
    handleCancelRemove,
  };
}
