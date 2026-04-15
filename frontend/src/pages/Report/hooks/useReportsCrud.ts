// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { generatePath, useNavigate } from 'react-router-dom';
import { IFilter } from '../../../config/interfaces';
import { APP_ROUTES } from '../../../config/routes.const';
import { useApiService } from '../../../context/ApiServiceContext';
import { getMutOut } from '../../../crud/crud.utils';
import {
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  crudReducer,
  CrudState,
  CRUD_STATE as CS,
  getInitialState,
} from '../../../crud/crudReducer';
import { useCrudNotifications } from '../../../hooks/crud/useCrudNotifications';
import { useCrudListLifecycle } from '../../../hooks/crud/useCrudListLifecycle';
import { useCrudMutationExecution } from '../../../hooks/crud/useCrudMutationExecution';
import { useCrudHandlersFactory } from '../../../hooks/crud/useCrudHandlersFactory';
import useList from '../../../hooks/useList';
import useMutate from '../../../hooks/useMutate';
import { ReportsFormData, ReportsModel } from '../../../models/reports.model';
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
  let safeMapId = mapId;
  if (!mapId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mapId)) {
    safeMapId = undefined;
  }
  const { t } = useTranslation();
  const apiService = useApiService();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(crudReducer, getInitialCrudState());
  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);

  const {
    activeSnackbars,
    formattedLoadError,
    setSuccessNotification,
    setOperationError,
    setListFetchError,
  } = useCrudNotifications({
    status: state.status,
    domainKey,
    t,
  });

  const prevMutateHookLoading = useRef<boolean | undefined>(undefined);
  const mutationTriggeredRef = useRef(false);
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

  useCrudListLifecycle<DSModel, DSFormData>({
    status: state.status,
    shouldLoadList: state.shouldLoadList,
    listData: listHookData,
    listLoading: listHookLoading,
    listError: listHookError,
    currentFilters,
    dispatch,
    setListTrigger,
    setListFetchError,
  });

  useCrudMutationExecution<DSModel, DSFormData, ModelPayload>({
    status: state.status,
    isMutating: state.isMutating,
    form: state.form,
    current: state.current,
    targetId: state.targetId,
    mutationFunctions: {
      create,
      update: updateWithCurrentMap,
      remove: removeWithCurrentMap,
    },
    mutationTriggeredRef,
    dataTransformer: (formData: DSFormData): ModelPayload => ({
      ...formData,
      frecuency: generateRRULE(formData.frecuency),
    }),
  });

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

  const {
    handleFiltersChange,
    handleNew,
    handleSave,
    handleFormChange,
    handleClosePanel,
    handleConfirmRemove,
    handleCancelRemove,
  } = useCrudHandlersFactory<DSModel, DSFormData, IFilter>({
    dispatch,
    current: state.current,
    setCurrentFilters,
  });

  const handleEdit = useCallback((record: DSModel): void => {
    const action: DSAction = { type: CAT.EDIT_FORM_REQ, payload: record };
    dispatch(action);
  }, []);

  const handleRemove = useCallback((record: DSModel): void => {
    const action: DSAction = { type: CAT.DELETE_CONFIRM_REQ, payload: { id: record.id, record } };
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
      if (
        !record.id ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.id)
      ) {
        return;
      }

      const safeReportId = record.id;

      let targetPath: string;

      if (
        safeMapId &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safeMapId)
      ) {
        targetPath = generatePath(APP_ROUTES.INSTANCES, {
          mapId: safeMapId,
          reportId: safeReportId,
        });
      } else {
        targetPath = generatePath(APP_ROUTES.INSTANCES_ALL, { reportId: safeReportId });
      }

      if (!targetPath.startsWith('/')) {
        throw new Error('Invalid navigation path');
      }

      navigate(targetPath);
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
      const mapIdToUse = safeMapId ?? state.current?.map_id;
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
