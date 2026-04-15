// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { IFilter } from '../../../config/interfaces';
import { APP_ROUTES } from '../../../config/routes.const';
import { useApiService } from '../../../context/ApiServiceContext';
import {
  buildErrorMessage,
  getErrSnack,
  getListAct,
  getMutCmd,
  getMutOut,
  getNotifications,
  shouldReload,
} from '../../../crud/crud.utils';
import {
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  crudReducer,
  CrudState,
  CRUD_STATE as CS,
  getInitialState,
} from '../../../crud/crudReducer';
import { useCrudState } from '../../../hooks/useCrudState';
import useList from '../../../hooks/useList';
import useMutate from '../../../hooks/useMutate';
import { ReportsFormData, ReportsModel } from '../../../models/reports.model';
import { sanitizeId } from '../../../utils/securityUtils';
import { generateRRULE } from '../utils/reportsRules';
import useReportExport from './useReportExport';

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
  const safeMapId = sanitizeId(mapId);

  const { t } = useTranslation();
  const apiService = useApiService();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(crudReducer, getInitialCrudState());

  const {
    currentFilters,
    setCurrentFilters,
    successNotification,
    setSuccessNotification,
    operationError,
    setOperationError,
    listFetchError,
    setListFetchError,
    activeSnackbars,
    setActiveSnackbars,
    prevMutateHookLoading,
    mutationTriggeredRef,
  } = useCrudState();
  const [formattedLoadError, setFormattedLoadError] = useState<string>('');
  const lastProcessedErrorRef = useRef<unknown>(null);

  const {
    data: listHookData,
    pagination,
    handlePageChange,
    handlePageSizeChange,
    currentPageSize,
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<DSModel>(
    apiService,
    'reports',
    {
      filters: safeMapId
        ? [...currentFilters, { field: 'map_id', op: 'eq' as IFilter['op'], value: safeMapId }]
        : currentFilters,
    },
    { enableServerPagination: true, initialPage: 1, initialPageSize: 10 },
  );

  type ModelPayload = Omit<
    DSModel,
    'id' | 'map_id' | 'owner_id' | 'createdAt' | 'updatedAt' | 'owner' | 'instances'
  >;

  const {
    create,
    update,
    remove,
    data: mutateHookData,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<ModelPayload, DSModel>(apiService, `maps/${safeMapId}/reports`);

  const currentRecordMapId = state.current?.map_id;
  const {
    update: updateWithCurrentMap,
    remove: removeWithCurrentMap,
    loading: currentMapMutateLoading,
    error: currentMapMutateError,
  } = useMutate<ModelPayload, DSModel>(apiService, `maps/${currentRecordMapId}/reports`);

  useEffect(() => {
    if (state.status === CS.LOADING && state.shouldLoadList) {
      setListTrigger(Date.now());
    }
  }, [state.status, state.shouldLoadList, setListTrigger, currentFilters]);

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
  }, [listHookData, listHookError, listHookLoading, state.status, state.shouldLoadList]);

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

      const convertToModel = (formData: DSFormData): ModelPayload => ({
        ...formData,
        frecuency: generateRRULE(formData.frecuency),
      });

      const mutationMap = {
        create: () => create(convertToModel(cmd.args[0] as DSFormData)),
        edit: () =>
          updateWithCurrentMap(cmd.args[0] as string, convertToModel(cmd.args[1] as DSFormData)),
        delete: () => removeWithCurrentMap(cmd.args[0] as string),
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
    updateWithCurrentMap,
    removeWithCurrentMap,
  ]);

  const handleMutationOutput = useCallback(() => {
    const isEditOrDelete = state.status === CS.SAVING_EDIT || state.status === CS.DELETING;
    const effectiveLoading = isEditOrDelete ? currentMapMutateLoading : mutateHookLoading;
    const effectiveError = isEditOrDelete ? currentMapMutateError : mutateHookError;

    const out = getMutOut<DSModel, DSFormData>(
      state.status,
      effectiveLoading,
      effectiveError,
      t(`${domainKey}.create_success`),
      t(`${domainKey}.edit_success`),
      t(`${domainKey}.delete_success`),
    );

    if (out) {
      if (out.dispatchAct) {
        dispatch(out.dispatchAct);
      }
      if (out.snack) setSuccessNotification(out.snack);
      if (out.error) {
        setOperationError(out.error);
        lastProcessedErrorRef.current = effectiveError;
      }
    }
    mutationTriggeredRef.current = false;
  }, [
    state.status,
    mutateHookLoading,
    mutateHookError,
    currentMapMutateLoading,
    currentMapMutateError,
    mutateHookData,
    t,
    domainKey,
  ]);

  useEffect(() => {
    const isEditOrDelete = state.status === CS.SAVING_EDIT || state.status === CS.DELETING;
    const effectiveLoading = isEditOrDelete ? currentMapMutateLoading : mutateHookLoading;
    const effectiveError = isEditOrDelete ? currentMapMutateError : mutateHookError;

    const loadingFinished = !effectiveLoading && prevMutateHookLoading.current === true;
    const hasError = state.isMutating && effectiveError && !effectiveLoading;
    const isNewError = effectiveError && effectiveError !== lastProcessedErrorRef.current;

    if (state.isMutating && (loadingFinished || (hasError && isNewError))) {
      handleMutationOutput();
    }
    prevMutateHookLoading.current = effectiveLoading;
  }, [state.isMutating, mutateHookLoading, currentMapMutateLoading, handleMutationOutput]);

  const clearNotificationStates = useCallback(() => {
    if (successNotification) setSuccessNotification(null);
    if (operationError) setOperationError(null);
    if (listFetchError) setListFetchError(null);
  }, [successNotification, operationError, listFetchError]);

  useEffect(() => {
    const loadErrorMsg = buildErrorMessage(listFetchError, t(`${domainKey}.load_error`), t);
    if (listFetchError) {
      setFormattedLoadError(loadErrorMsg);
    }

    const mutateErrorMsg = buildErrorMessage(operationError, t(`${domainKey}.mutate_error`), t);
    const deleteErrorMsg = buildErrorMessage(operationError, t(`${domainKey}.delete_error`), t);

    const newNotif = getNotifications({
      status: state.status,
      successInfo: successNotification,
      operationError,
      listFetchError,
      errorMessages: {
        mutateErrorMsg,
        deleteErrorMsg,
        loadErrorMsg,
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
    const action: DSAction = { type: CAT.DELETE_CONFIRM_REQ, payload: { id: record.id, record } };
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

  const handleDetails = useCallback((record: DSModel): void => {
    const action: DSAction = { type: CAT.VIEW_FORM_REQ, payload: record };
    dispatch(action);
  }, []);

  const handleSwitchToEdit = useCallback((): void => {
    const action: DSAction = { type: CAT.SWITCH_TO_EDIT };
    dispatch(action);
  }, []);

  const handleInstanceHistory = useCallback(
    (record: DSModel): void => {
      const safeReportId = sanitizeId(record.id);

      if (!safeReportId) {
        return;
      }

      if (safeMapId) {
        navigate(
          APP_ROUTES.INSTANCES.replace(':mapId', safeMapId).replace(':reportId', safeReportId),
        );
      } else {
        navigate(APP_ROUTES.INSTANCES_ALL.replace(':reportId', safeReportId));
      }
    },
    [navigate, safeMapId],
  );

  const { exportReport, isExporting } = useReportExport({
    domainKey,
    setSuccessNotification,
    setOperationError,
  });

  const handleExport = useCallback(
    async (reportId: string): Promise<void> => {
      const mapIdToUse = safeMapId || state.current?.map_id;
      if (!mapIdToUse) {
        return;
      }
      await exportReport(mapIdToUse, reportId);
    },
    [safeMapId, exportReport, state.current?.map_id],
  );

  return {
    state,
    currentFilters,
    activeSnackbars,
    listHookError,
    formattedLoadError,
    pagination,
    currentPageSize,
    isExporting,
    handlers: {
      onFiltersChange: handleFiltersChange,
      onNew: handleNew,
      onEdit: handleEdit,
      onSave: handleSave,
      onFormChange: handleFormChange,
      onClosePanel: handleClosePanel,
      onRemove: handleRemove,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      onDetails: handleDetails,
      onSwitchToEdit: handleSwitchToEdit,
      onInstanceHistory: handleInstanceHistory,
      onExport: handleExport,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange,
    },
  };
};

export default useReportsCrud;
