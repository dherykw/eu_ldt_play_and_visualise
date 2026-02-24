// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { useEffect } from 'react';
import { NavigateFunction } from 'react-router-dom';
import { APP_ROUTES } from '../../../config/routes.const';
import { CRUD_STATE as CS, CrudStateType } from '../../../crud/crudReducer';

interface UseNavigateAfterLoadingParams {
  status: CrudStateType;
  isLoadingList: boolean;
  navigateAfterSaveRef: { current: boolean };
  setListTrigger: (trigger: number) => void;
  navigate: NavigateFunction;
}

export const useNavigateAfterLoading = ({
  status,
  isLoadingList,
  navigateAfterSaveRef,
  setListTrigger,
  navigate,
}: UseNavigateAfterLoadingParams): void => {
  useEffect(() => {
    if (status === CS.LOADING && isLoadingList) {
      setListTrigger(Date.now());
    }
    if (status === CS.LOADING && isLoadingList && navigateAfterSaveRef.current) {
      navigateAfterSaveRef.current = false;
      navigate(APP_ROUTES.MAPS_VISUALISATION);
    }
  }, [status, isLoadingList, setListTrigger, navigate, navigateAfterSaveRef]);
};
