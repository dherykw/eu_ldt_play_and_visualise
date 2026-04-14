// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useReducer, useState } from 'react';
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
import { ReportsFormData, ReportsModel } from '../../../models/reports.model';
import { generateRRULE } from '../utils/reportsRules';
import useReportExport from './useReportExport';

type DSModel = ReportsModel;
type DSFormData = ReportsFormData;
type DSState = CrudState<DSModel, DSFormData>;
type DSAction = CrudAction<DSModel, DSFormData>;

interface UseAllReportsCrudProps {
  domainKey: string;
}

const getInitialCrudState = (): DSState => ({
  ...getInitialState<DSModel, DSFormData>(CS.LOADING),
  viewMode: 'list',
  hasKanbanView: false,
});

const useAllReportsCrud = ({ domainKey }: UseAllReportsCrudProps) => {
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
      filters: currentFilters,
    },
    { enableServerPagination: true, initialPage: 1, initialPageSize: 10 },
  );

  type ModelPayload = Omit<
    DSModel,
    'id' | 'owner_id' | 'createdAt' | 'updatedAt' | 'owner' | 'instances'
  > & { map_id: string };

  const [mutateHookLoading, setMutateHookLoading] = useState(false);
  const [mutateHookError, setMutateHookError] = useState<Error | null>(null);

  const createReport = useCallback(
    async (payload: ModelPayload): Promise<DSModel> => {
      setMutateHookLoading(true);
      setMutateHookError(null);
      const { map_id, ...body } = payload;
      try {
        const response = await apiService.create<typeof body, DSModel>(
          `maps/${map_id}/reports`,
          body,
        );
        return response;
      } catch (error) {
        setMutateHookError(error as Error);
        throw error;
      } finally {
        setMutateHookLoading(false);
      }
    },
    [apiService],
  );

  const updateReport = useCallback(
    async (id: string, payload: ModelPayload): Promise<DSModel> => {
      setMutateHookLoading(true);
      setMutateHookError(null);
      const { map_id, ...body } = payload;
      try {
        const response = await apiService.update<typeof body, DSModel>(
          `maps/${map_id}/reports`,
          id,
          body,
        );
        return response;
      } catch (error) {
        setMutateHookError(error as Error);
        throw error;
      } finally {
        setMutateHookLoading(false);
      }
    },
    [apiService],
  );

  const removeReport = useCallback(
    async (id: string, mapId: string): Promise<void> => {
      setMutateHookLoading(true);
      setMutateHookError(null);
      try {
        await apiService.delete(`maps/${mapId}/reports`, id);
      } catch (error) {
        setMutateHookError(error as Error);
        throw error;
      } finally {
        setMutateHookLoading(false);
      }
    },
    [apiService],
  );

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

      const convertToModel = (formData: DSFormData): ModelPayload => {
        const mapIdValue =
          (formData as DSFormData & { map_id?: string }).map_id ?? state.current?.map_id;
        if (!mapIdValue) {
          throw new Error('map_id is required for report operations');
        }
        return {
          ...formData,
          map_id: mapIdValue,
          frecuency: generateRRULE(formData.frecuency),
        };
      };

      const mutationMap = {
        create: () => createReport(convertToModel(cmd.args[0] as DSFormData)),
        edit: () => updateReport(cmd.args[0] as string, convertToModel(cmd.args[1] as DSFormData)),
        delete: () => {
          const reportId = cmd.args[0] as string;
          const mapIdForDelete = state.current?.map_id;
          if (!mapIdForDelete) {
            throw new Error('map_id is required for delete operation');
          }
          return removeReport(reportId, mapIdForDelete);
        },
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
    createReport,
    updateReport,
    removeReport,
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
      if (out.dispatchAct) {
        dispatch(out.dispatchAct);
      }
      if (out.snack) setSuccessNotification(out.snack);
      if (out.error) setOperationError(out.error);
    }
    mutationTriggeredRef.current = false;
  }, [state.status, mutateHookLoading, mutateHookError, t, domainKey]);

  useEffect(() => {
    const loadingFinished = !mutateHookLoading && prevMutateHookLoading.current === true;
    const hasError = state.isMutating && mutateHookError && !mutateHookLoading;

    if (state.isMutating && (loadingFinished || hasError)) {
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
      navigate(APP_ROUTES.INSTANCES_ALL.replace(':reportId', record.id));
    },
    [navigate],
  );

  const { exportReport, isExporting } = useReportExport({
    domainKey,
    setSuccessNotification,
    setOperationError,
  });

  const handleExport = useCallback(
    async (reportId: string): Promise<void> => {
      const report = state.items.find((r) => r.id === reportId);
      if (!report) {
        return;
      }
      await exportReport(report.map_id, reportId);
    },
    [state.items, exportReport],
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
      onPageChange: handlePageChange!,
      onPageSizeChange: handlePageSizeChange!,
    },
  };
};

export default useAllReportsCrud;
