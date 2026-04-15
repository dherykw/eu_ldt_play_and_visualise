// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect } from 'react';
import { CRUD_ACTION_TYPE as CAT } from '../../crud/crudReducer';
import { getListAct, shouldReload } from '../../crud/crud.utils';
import type { UseCrudListLifecycleParams } from './types';

export function useCrudListLifecycle<TModel extends { id: string }, TFormData>(
  params: UseCrudListLifecycleParams<TModel, TFormData>,
): void {
  const {
    status,
    shouldLoadList,
    listData,
    listLoading,
    listError,
    currentFilters,
    dispatch,
    setListTrigger,
    setListFetchError,
    recordLoader,
  } = params;

  useEffect(() => {
    if (recordLoader && status === 'LOADING' && shouldLoadList) {
      recordLoader.navigate(recordLoader.breadcrumbPath);
    }
  }, [recordLoader, status, shouldLoadList]);

  useEffect(() => {
    if (!recordLoader && status === 'LOADING' && shouldLoadList) {
      setListTrigger(Date.now());
    }
  }, [recordLoader, status, shouldLoadList, setListTrigger]);

  useEffect(() => {
    if (recordLoader) {
      return;
    }
    const act = getListAct<TModel, TFormData>(listLoading, listError, listData, status);
    if (act) {
      dispatch(act.dispatchAct);
    }
  }, [listData, listError, listLoading, status, recordLoader, dispatch]);

  useEffect(() => {
    if (listError && !recordLoader) {
      setListFetchError(listError);
    }
  }, [listError, recordLoader, setListFetchError]);

  useEffect(() => {
    if (shouldReload(status)) {
      dispatch({ type: CAT.LOAD_REQ });
    }
  }, [status, dispatch]);

  useEffect(() => {
    setListTrigger(Date.now());
  }, [currentFilters, setListTrigger]);
}
