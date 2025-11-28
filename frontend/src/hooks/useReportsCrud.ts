// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useEffect, useState, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getListAct,
  getMutCmd,
  getMutOut,
  shouldReload,
  getNotifications,
  getErrSnack,
} from '../crud/crud.utils';
import {
  crudReducer,
  getInitialState,
  CRUD_STATE as CS,
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  CrudState,
} from '../crud/crudReducer';
import { IFilter } from '../config/interfaces';
import { useApiService } from '../context/ApiServiceContext';
import useList from './useList';
import useMutate from './useMutate';
import type { PVSnackbarProps } from '../components/PVSnackbar/PVSnackbar';
import { ReportsModel, ReportsFormData } from '../models/reports.model';

type DSModel = ReportsModel;
type DSFormData = ReportsFormData;
type DSState = CrudState<DSModel, DSFormData>;
type DSAction = CrudAction<DSModel, DSFormData>;

interface UseReportsCrudProps {
  mapId: string | undefined;
  domainKey: string;
}

const getInitialCrudState = (): DSState => ({
  ...getInitialState<DSModel, DSFormData>(CS.LOADING),
  viewMode: 'list',
  hasKanbanView: false,
});

const useReportsCrud = ({ mapId, domainKey }: UseReportsCrudProps) => {
  const { t } = useTranslation();
  const apiService = useApiService();

  const [state, dispatch] = useReducer(crudReducer, getInitialCrudState());
  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [successNotification, setSuccessNotification] = useState<{
    message: string;
    severity: 'success';
  } | null>(null);
  const [operationError, setOperationError] = useState<unknown>(null);
  const [listFetchError, setListFetchError] = useState<unknown>(null);
  const [activeSnackbars, setActiveSnackbars] = useState<(PVSnackbarProps & { id: string })[]>([]);

  const prevMutateHookLoading = useRef<boolean | undefined>(undefined);
  const mutationTriggeredRef = useRef(false);

  const {
    data: listHookData,
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<DSModel>(apiService, 'reports', {
    filters: [
      ...currentFilters,
      { field: 'map_id', op: 'eq' as IFilter['op'], value: mapId ?? '' },
    ],
  });

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<DSFormData, DSModel>(apiService, `maps/${mapId}/reports`);

  useEffect(() => {
    if (state.status === CS.LOADING && state.isLoadingList) {
      setListTrigger(Date.now());
    }
  }, [state.status, state.isLoadingList, setListTrigger]);

  useEffect(() => {
    const act = getListAct<DSModel, DSFormData>(
      listHookLoading,
      listHookError,
      listHookData,
      state.status,
    );
    if (act) {
      dispatch(act.dispatchAct);
      if (act.error) {
        setListFetchError(act.error);
      }
    }
  }, [listHookData, listHookError, listHookLoading, state.status]);

  useEffect(() => {
    const performMutation = async (): Promise<void> => {
      const cmd = getMutCmd<DSModel, DSFormData>(
        state.status,
        state.form,
        state.current,
        state.targetId,
      );
      if (!state.isMutating || !cmd || mutationTriggeredRef.current) return;

      mutationTriggeredRef.current = true;

      const mutationMap = {
        create: () => create(cmd.args[0] as DSFormData),
        edit: () => update(cmd.args[0] as string, cmd.args[1] as DSFormData),
        delete: () => remove(cmd.args[0] as string),
      };

      const mutationFn = mutationMap[cmd.type];
      if (mutationFn) {
        await mutationFn();
      }
    };

    performMutation();
  }, [
    state.status,
    state.isMutating,
    state.form,
    state.current,
    state.targetId,
    create,
    update,
    remove,
  ]);

  const handleMutationOutput = useCallback(() => {
    const out = getMutOut<DSModel, DSFormData>(
      state.status,
      mutateHookLoading,
      mutateHookError,
      t(`${domainKey}.create_success`),
      t(`${domainKey}.edit_success`),
      t(`${domainKey}.delete_success`),
    );

    if (out) {
      if (out.dispatchAct) dispatch(out.dispatchAct);
      if (out.snack) setSuccessNotification(out.snack);
      if (out.error) setOperationError(out.error);
    }
    mutationTriggeredRef.current = false;
  }, [state.status, mutateHookLoading, mutateHookError, t, domainKey]);

  useEffect(() => {
    if (state.isMutating && !mutateHookLoading && prevMutateHookLoading.current === true) {
      handleMutationOutput();
    }
    prevMutateHookLoading.current = mutateHookLoading;
  }, [state.isMutating, mutateHookLoading, handleMutationOutput]);

  const clearNotificationStates = useCallback(() => {
    if (successNotification) setSuccessNotification(null);
    if (operationError) setOperationError(null);
    if (listFetchError) setListFetchError(null);
  }, [successNotification, operationError, listFetchError]);

  useEffect(() => {
    const newNotif = getNotifications({
      status: state.status,
      successInfo: successNotification,
      operationError,
      listFetchError,
      errorMessages: {
        mutateErrorMsg: t(`${domainKey}.mutate_error`),
        deleteErrorMsg: t(`${domainKey}.delete_error`),
        loadErrorMsg: t(`${domainKey}.load_error`),
      },
      getErrSnackFunc: getErrSnack,
    });

    if (newNotif.length > 0) {
      setActiveSnackbars((prevSnackbars) => [
        ...prevSnackbars,
        ...newNotif.map((snack) => ({ ...snack, id: crypto.randomUUID() })),
      ]);
    }

    clearNotificationStates();
  }, [state.status, t, domainKey, clearNotificationStates]);

  useEffect(() => {
    if (shouldReload(state.status)) {
      const action: DSAction = { type: CAT.LOAD_REQ };
      dispatch(action);
    }
  }, [state.status]);

  useEffect(() => {
    setListTrigger(Date.now());
  }, [currentFilters, setListTrigger]);

  const handleFiltersChange = useCallback((filters: IFilter[]): void => {
    setCurrentFilters(filters);
  }, []);

  const handleToggleFilters = useCallback((): void => {
    setShowFilters((prev) => !prev);
  }, []);

  const handleNew = useCallback((): void => {
    const action: DSAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, []);

  const handleEdit = useCallback((record: DSModel): void => {
    const action: DSAction = { type: CAT.EDIT_FORM_REQ, payload: record };
    dispatch(action);
  }, []);

  const handleSave = useCallback(
    (formData: DSFormData): void => {
      const formUpdateAction: DSAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(formUpdateAction);
      if (state.current?.id) {
        const saveEditAction: DSAction = { type: CAT.SAVE_EDIT_REQ };
        dispatch(saveEditAction);
      } else {
        const saveNewAction: DSAction = { type: CAT.SAVE_NEW_REQ };
        dispatch(saveNewAction);
      }
    },
    [state.current],
  );

  const handleFormChange = useCallback((formData: DSFormData): void => {
    const action: DSAction = { type: CAT.FORM_UPDATE, payload: formData };
    dispatch(action);
  }, []);

  const handleClosePanel = useCallback((): void => {
    const action: DSAction = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, []);

  const handleRemove = useCallback((record: DSModel): void => {
    const action: DSAction = { type: CAT.DELETE_CONFIRM_REQ, payload: { id: record.id } };
    dispatch(action);
  }, []);

  const handleConfirmRemove = useCallback((): void => {
    const action: DSAction = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, []);

  const handleCancelRemove = useCallback((): void => {
    const action: DSAction = { type: CAT.DELETE_CONFIRM_CANCEL };
    dispatch(action);
  }, []);

  return {
    state,
    currentFilters,
    showFilters,
    activeSnackbars,
    listHookError,
    handlers: {
      onToggleFilters: handleToggleFilters,
      onFiltersChange: handleFiltersChange,
      onNew: handleNew,
      onEdit: handleEdit,
      onSave: handleSave,
      onFormChange: handleFormChange,
      onClosePanel: handleClosePanel,
      onRemove: handleRemove,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
    },
  };
};

export default useReportsCrud;
