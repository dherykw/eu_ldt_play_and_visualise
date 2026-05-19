// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { IFilter } from '../config/interfaces';
import { ACCESS_PERMISSIONS } from '../config/routes.const';
import { useActiveSession } from '../context/ActiveSessionContext';
import { useApiService } from '../context/ApiServiceContext';
import { useBreadcrumb } from '../context/BreadcrumbContext';
import { createPageActionButton, getCrumbCfg } from '../crud/crud.utils';
import { getDeleteConfirmationContent } from '../crud/crudDelete.utils';
import {
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  crudReducer,
  CrudState,
  CRUD_STATE as CS,
  getInitialState,
} from '../crud/crudReducer';
import { getShowUI } from '../crud/getShowUI';
import type { CrudPageConfig, CrudPageResult } from '../crud/types';
import { CustomError } from '../services/api/IApiService';
import { DependencyResponse } from '../types/dependencies.types';
import { useCrudHandlersFactory } from './crud/useCrudHandlersFactory';
import { useCrudListLifecycle } from './crud/useCrudListLifecycle';
import { useCrudMutationExecution } from './crud/useCrudMutationExecution';
import { useCrudNotifications } from './crud/useCrudNotifications';
import useList from './useList';
import useMutate from './useMutate';
import { useMutationCompletion } from './useMutationCompletion';

export function useCrudPage<TModel extends { id: string }, TFormData>(
  config: CrudPageConfig<TModel, TFormData>,
): CrudPageResult<TModel, TFormData> {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const navigate = useNavigate();

  const {
    domain: domainConfig,
    domainKey,
    breadcrumb,
    components,
    viewMode,
    hasKanbanView,
    pagination,
    recordLoader,
  } = config;
  const domain = typeof domainConfig === 'function' ? domainConfig() : domainConfig;
  const localReducer: React.Reducer<
    CrudState<TModel, TFormData>,
    CrudAction<TModel, TFormData>
  > = crudReducer;

  const initialState: CrudState<TModel, TFormData> = {
    ...getInitialState<TModel, TFormData>(CS.LOADING),
    viewMode: viewMode ?? 'list',
    hasKanbanView: hasKanbanView ?? false,
    ...(!recordLoader ? {} : { shouldLoadList: false }),
  };

  const [state, dispatch] = useReducer(localReducer, initialState);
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
    pagination: paginationState,
    handlePageChange,
    handlePageSizeChange,
    currentPageSize,
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<TModel>(
    apiService,
    domain,
    { filters: currentFilters },
    {
      enableServerPagination: pagination?.enableServerPagination ?? true,
      initialPage: pagination?.initialPage ?? 1,
      initialPageSize: pagination?.initialPageSize ?? 10,
    },
  );

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<TFormData, TModel>(apiService, domain);

  useCrudListLifecycle<TModel, TFormData>({
    status: state.status,
    shouldLoadList: state.shouldLoadList,
    listData: listHookData,
    listLoading: listHookLoading,
    listError: listHookError,
    currentFilters,
    dispatch,
    setListTrigger,
    setListFetchError,
    recordLoader: recordLoader
      ? {
          navigate: (path: string) => {
            navigate(path);
          },
          breadcrumbPath: breadcrumb.path,
        }
      : undefined,
  });

  useCrudMutationExecution<TModel, TFormData>({
    status: state.status,
    isMutating: state.isMutating,
    form: state.form,
    current: state.current,
    targetId: state.targetId,
    mutationFunctions: {
      create,
      update,
      remove,
    },
    mutationTriggeredRef,
  });

  useMutationCompletion<TModel, TFormData>({
    isMutating: state.isMutating,
    status: state.status,
    mutateLoading: mutateHookLoading,
    mutateError: mutateHookError,
    dispatch,
    setSuccessNotification,
    setOperationError,
    prevLoadingRef: prevMutateHookLoading,
    mutationTriggeredRef,
    lastProcessedErrorRef,
    successMessages: config.successMessages ?? {
      create: t(`${domainKey}.create_success`),
      edit: t(`${domainKey}.edit_success`),
      delete: t(`${domainKey}.delete_success`),
    },
  });

  // Update breadcrumbs based on current status
  useEffect(() => {
    const viewLabel = config.isReadOnlyView ? t(`${domainKey}.view`) : undefined;
    const currentCrumbs = getCrumbCfg(
      state.status,
      breadcrumb,
      t(`${domainKey}.create`),
      t(`${domainKey}.edit`),
      viewLabel,
    );
    const fullCrumbs = config.parentBreadcrumbs
      ? [...config.parentBreadcrumbs, ...currentCrumbs]
      : currentCrumbs;
    setBreadcrumbs(fullCrumbs);
  }, [
    state.status,
    setBreadcrumbs,
    t,
    breadcrumb,
    domainKey,
    config.parentBreadcrumbs,
    config.isReadOnlyView,
  ]);

  // Load record by ID when recordLoader is provided
  useEffect(() => {
    if (!recordLoader || state.status !== CS.LOADING || state.shouldLoadList) {
      return;
    }

    const loadRecordById = async (): Promise<void> => {
      try {
        const record = await recordLoader.loadById(recordLoader.recordId);
        dispatch({ type: CAT.VIEW_FORM_REQ, payload: record });
      } catch (error) {
        navigate(error instanceof CustomError ? `/${error.code}` : '/400');
      }
    };

    loadRecordById();
  }, [recordLoader, state.status, state.shouldLoadList]);

  const {
    handleFiltersChange,
    handleNew,
    handleSave,
    handleFormChange,
    handleClosePanel: handleCloseMutationPanel,
    handleConfirmRemove,
    handleCancelRemove,
  } = useCrudHandlersFactory<TModel, TFormData, IFilter>({
    dispatch,
    current: state.current,
    setCurrentFilters,
  });

  const handleEdit = useCallback(
    async (record: TModel): Promise<void> => {
      try {
        const currentData = await apiService.request<TModel>(`${domain}/${record.id}`, 'GET');
        const action: CrudAction<TModel, TFormData> = {
          type: CAT.EDIT_FORM_REQ,
          payload: currentData,
        };
        dispatch(action);
      } catch (error) {
        setOperationError(error);
      }
    },
    [apiService, domain, t, domainKey, setOperationError],
  );

  const handleRemove = useCallback(
    async (record: TModel): Promise<void> => {
      try {
        const result = await apiService.request<{
          hasDependencies: boolean;
          dependencies: DependencyResponse | null;
        }>(`${domain}/${record.id}/check-dependencies`, 'GET');

        dispatch({
          type: CAT.DELETE_CONFIRM_REQ,
          payload: {
            id: record.id,
            record,
            dependencies: result.dependencies,
          },
        });
      } catch (error) {
        setOperationError(error);
      }
    },
    [apiService, t, domain, domainKey, setOperationError],
  );

  const handleToggleView = useCallback((): void => {
    dispatch({ type: CAT.TOGGLE_VIEW });
  }, []);

  // Props to be passed to CrudView
  const uiFlags = useMemo(
    () =>
      getShowUI({
        opStatus: state.status,
        userWantsFilters: state.items.length > 0 || currentFilters.length > 0,
        hasLoadError: !!listHookError,
        itemCount: state.items.length,
        hasFilterComponent: true,
        hasFormComponent: true,
        viewMode: state.viewMode,
        hasKanbanView: state.hasKanbanView,
        showFiltersInKanban: true,
      }),
    [
      state.status,
      listHookError,
      state.items.length,
      currentFilters.length,
      state.viewMode,
      state.hasKanbanView,
    ],
  );

  const { user } = useActiveSession();

  const pageActions = useMemo(() => {
    const isEmptyOrListOrError =
      state.status === CS.EMPTY_VIEW ||
      state.status === CS.LIST_VIEW ||
      state.status === CS.LOAD_ERROR;
    const isBusy =
      state.status === CS.LOADING ||
      state.status === CS.SAVING_NEW ||
      state.status === CS.SAVING_EDIT ||
      state.status === CS.DELETING ||
      state.status === CS.CONFIRM_DEL;

    if (!isEmptyOrListOrError && !isBusy) {
      return [];
    }

    const canCreate =
      user?.roles?.some((role) =>
        ([ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN] as string[]).includes(role),
      ) ?? false;

    if (!canCreate) {
      return [];
    }

    return [createPageActionButton(t(`${domainKey}.create_button`), handleNew, isBusy)];
  }, [t, handleNew, state.status, domainKey, user]);

  const pageTitle = useMemo(() => {
    if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
      return t(`${domainKey}.create`);
    }
    if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
      return t(`${domainKey}.edit`);
    }
    if (config.pageTitleOverride) {
      return config.pageTitleOverride;
    }
    return breadcrumb.label;
  }, [state.status, t, domainKey, breadcrumb.label, config.pageTitleOverride]);

  const baseListActions = useMemo(
    () => ({
      onEdit: handleEdit,
      onRemove: handleRemove,
      ...config.customHandlers,
    }),
    [handleEdit, handleRemove, config.customHandlers],
  );

  const handlers = useMemo(
    () => ({
      onFiltersChange: handleFiltersChange,
      onNew: handleNew,
      onSave: handleSave,
      onFormChange: handleFormChange,
      onClosePanel: handleCloseMutationPanel,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange,
      onToggleView: state.hasKanbanView ? handleToggleView : undefined,
      listActions: baseListActions,
    }),
    [
      handleFiltersChange,
      handleNew,
      handleSave,
      handleFormChange,
      handleCloseMutationPanel,
      handleConfirmRemove,
      handleCancelRemove,
      handlePageChange,
      handlePageSizeChange,
      handleToggleView,
      baseListActions,
      state.hasKanbanView,
    ],
  );

  const text = useMemo(
    () => ({
      domain: domainKey.replace('domains.', ''),
      deleteTitle: t(`${domainKey}.delete_title`),
      deleteBody: getDeleteConfirmationContent(t, domainKey),
    }),
    [domainKey, t],
  );

  const crudViewProps = useMemo(
    () => ({
      components,
      uiFlags,
      pageTitle,
      pageActions,
      activeSnackbars,
      listHookError: listHookError as { code?: string; message?: string } | null,
      loadErrorMessage: formattedLoadError,
      items: state.items,
      currentRecord: state.current ?? null,
      currentFilters,
      isMutating: state.isMutating,
      dependencies: state.dependencies,
      activeView: state.viewMode,
      pagination: paginationState,
      currentPageSize,
      handlers,
      text,
      t,
    }),
    [
      components,
      uiFlags,
      pageTitle,
      pageActions,
      activeSnackbars,
      listHookError,
      formattedLoadError,
      state.items,
      state.current,
      currentFilters,
      state.isMutating,
      state.dependencies,
      state.viewMode,
      paginationState,
      currentPageSize,
      handlers,
      text,
      t,
    ],
  );

  return {
    crudViewProps,
    utils: {
      reloadList: () => setListTrigger(Date.now()),
      status: state.status,
      isLoading: listHookLoading,
      isMutating: state.isMutating,
    },
  };
}
