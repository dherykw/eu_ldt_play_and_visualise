// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useApiService } from '../context/ApiServiceContext';
import { useBreadcrumb } from '../context/BreadcrumbContext';
import type { PVSnackbarProps } from '../components/PVSnackbar/PVSnackbar';
import { IFilter } from '../config/interfaces';
import { DependencyResponse } from '../types/dependencies.types';
import useList from './useList';
import useMutate from './useMutate';
import { useMutationCompletion } from './useMutationCompletion';
import {
  buildErrorMessage,
  createPageActionButton,
  getCrumbCfg,
  getErrSnack,
  getListAct,
  getMutCmd,
  getNotifications,
  shouldReload,
} from '../crud/crud.utils';
import { getDeleteConfirmationContent } from '../crud/crudDelete.utils';
import {
  CRUD_ACTION_TYPE as CAT,
  crudReducer,
  CrudStateType,
  CRUD_STATE as CS,
  getInitialState,
} from '../crud/crudReducer';
import { getShowUI } from '../crud/getShowUI';
import type { CrudPageConfig, CrudPageResult } from '../crud/types';

export function useCrudPage<TModel extends { id: string }, TFormData>(
  config: CrudPageConfig<TModel, TFormData>,
): CrudPageResult<TModel, TFormData> {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const navigate = useNavigate();

  const {
    domain,
    domainKey,
    breadcrumb,
    components,
    viewMode,
    hasKanbanView,
    pagination,
    recordLoader,
  } = config;

  const isListMode = !recordLoader;
  const isRecordMode = !!recordLoader;

  const [state, dispatch] = useReducer(crudReducer<TModel, TFormData>, {
    ...getInitialState<TModel, TFormData>(
      CS.LOADING,
      [],
      hasKanbanView ?? false,
      isRecordMode ? 'record' : 'list',
    ),
    viewMode: viewMode ?? 'list',
    hasKanbanView: hasKanbanView ?? false,
  });

  const [successNotification, setSuccessNotification] = useState<{
    message: string;
    severity: 'success';
  } | null>(null);
  const [operationError, setOperationError] = useState<unknown>(null);
  const [listFetchError, setListFetchError] = useState<unknown>(null);
  const [formattedLoadError, setFormattedLoadError] = useState<string>('');
  const [activeSnackbars, setActiveSnackbars] = useState<(PVSnackbarProps & { id: string })[]>([]);

  const prevMutateHookLoading = useRef<boolean | undefined>(undefined);
  const mutationTriggeredRef = useRef(false);
  const lastProcessedErrorRef = useRef<unknown>(null);
  const prevStatusRef = useRef<CrudStateType | undefined>(undefined);

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<TFormData, TModel>(apiService, domain);

  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);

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

  // Trigger initial list load when in list mode and loading state
  useEffect(() => {
    if (isListMode && state.status === CS.LOADING && state.shouldLoadList) {
      setListTrigger(Date.now());
    }
  }, [isListMode, state.status, state.shouldLoadList, setListTrigger]);

  // Process list hook results and update CRUD state
  useEffect(() => {
    if (!isListMode) return;

    const act = getListAct<TModel, TFormData>(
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
  }, [isListMode, listHookData, listHookError, listHookLoading, state.status]);

  // Reload list when filters change
  useEffect(() => {
    if (!isListMode) return;
    setListTrigger(Date.now());
  }, [isListMode, currentFilters, setListTrigger]);

  // Load individual record by ID when in record mode
  useEffect(() => {
    if (!isRecordMode || state.status !== CS.LOADING || state.shouldLoadList) return;

    const loadRecordById = async (): Promise<void> => {
      if (!recordLoader) return;
      try {
        const record = await recordLoader.loadById(recordLoader.recordId);
        dispatch({ type: CAT.VIEW_FORM_REQ, payload: record });
      } catch {
        recordLoader.onNotFound();
      }
    };

    loadRecordById();
  }, [isRecordMode, recordLoader, state.status, state.shouldLoadList]);

  // Navigate back to list after mutation in record mode
  useEffect(() => {
    if (!isRecordMode) return;

    const transitionedToLoading =
      prevStatusRef.current !== undefined &&
      prevStatusRef.current !== CS.LOADING &&
      state.status === CS.LOADING;

    if (transitionedToLoading && !state.shouldLoadList) {
      navigate(breadcrumb.path, { replace: true });
    }

    prevStatusRef.current = state.status;
  }, [isRecordMode, state.status, state.shouldLoadList, navigate, breadcrumb.path]);

  // Execute mutation operations (create, update, delete)
  useEffect(() => {
    const performMutation = async (): Promise<void> => {
      const cmd = getMutCmd<TModel, TFormData>(
        state.status,
        state.form,
        state.current,
        state.targetId,
      );
      if (!state.isMutating || !cmd || mutationTriggeredRef.current) return;

      mutationTriggeredRef.current = true;

      if (cmd.type === 'create') {
        await create(cmd.args[0]);
      } else if (cmd.type === 'edit') {
        await update(cmd.args[0], cmd.args[1]);
      } else if (cmd.type === 'delete') {
        await remove(cmd.args[0]);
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

  // Manage snackbar notifications for success and error messages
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
      errorMessages: { mutateErrorMsg, deleteErrorMsg, loadErrorMsg },
      getErrSnackFunc: getErrSnack,
    });

    if (newNotif.length > 0) {
      setActiveSnackbars((prev) => [
        ...prev,
        ...newNotif.map((snack: PVSnackbarProps) => ({ ...snack, id: String(Date.now()) })),
      ]);
    }

    if (successNotification) setSuccessNotification(null);
    if (operationError) setOperationError(null);
    if (listFetchError) setListFetchError(null);
  }, [state.status, t, successNotification, operationError, listFetchError, domainKey]);

  // Trigger reload after successful mutations
  useEffect(() => {
    if (shouldReload(state.status)) {
      dispatch({ type: CAT.LOAD_REQ });
    }
  }, [state.status]);

  // Update breadcrumb navigation based on current state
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

  const handleFiltersChange = useCallback((filters: IFilter[]): void => {
    setCurrentFilters(filters);
  }, []);

  const handleNew = useCallback((): void => {
    dispatch({ type: CAT.NEW_FORM_REQ });
  }, []);

  const handleEdit = useCallback(
    async (record: TModel): Promise<void> => {
      try {
        const currentData = await apiService.request<TModel>(`${domain}/${record.id}`, 'GET');
        dispatch({ type: CAT.EDIT_FORM_REQ, payload: currentData });
      } catch (error) {
        const errorMessage = buildErrorMessage(error, t(`${domainKey}.load_error`), t);
        setActiveSnackbars((prev) => [
          ...prev,
          { message: errorMessage, severity: 'error' as const, id: String(Date.now()) },
        ]);
      }
    },
    [apiService, domain, t, domainKey],
  );

  const handleSave = useCallback(
    (formData: TFormData): void => {
      dispatch({ type: CAT.FORM_UPDATE, payload: formData });
      dispatch({ type: state.current?.id ? CAT.SAVE_EDIT_REQ : CAT.SAVE_NEW_REQ });
    },
    [state.current],
  );

  const handleFormChange = useCallback((formData: TFormData): void => {
    dispatch({ type: CAT.FORM_UPDATE, payload: formData });
  }, []);

  const handleCloseMutationPanel = useCallback((): void => {
    dispatch({ type: CAT.FORM_CLOSE, reload: false });
  }, []);

  const handleRemove = useCallback(
    async (record: TModel): Promise<void> => {
      try {
        const result = await apiService.request<{
          hasDependencies: boolean;
          dependencies: DependencyResponse | null;
        }>(`${domain}/${record.id}/check-dependencies`, 'GET');

        dispatch({
          type: CAT.DELETE_CONFIRM_REQ,
          payload: { id: record.id, record, dependencies: result.dependencies },
        });
      } catch (error) {
        const errorMessage = buildErrorMessage(error, t(`${domainKey}.delete_error`), t);
        setActiveSnackbars((prev) => [
          ...prev,
          { message: errorMessage, severity: 'error' as const, id: String(Date.now()) },
        ]);
      }
    },
    [apiService, t, domain, domainKey],
  );

  const handleConfirmRemove = useCallback((): void => {
    dispatch({ type: CAT.DELETE_REQ });
  }, []);

  const handleCancelRemove = useCallback((): void => {
    dispatch({ type: CAT.DELETE_CONFIRM_CANCEL });
  }, []);

  const handleToggleView = useCallback((): void => {
    dispatch({ type: CAT.TOGGLE_VIEW });
  }, []);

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

  const pageActions = useMemo(() => {
    const isVisibleStatus =
      state.status === CS.EMPTY_VIEW ||
      state.status === CS.LIST_VIEW ||
      state.status === CS.LOAD_ERROR;
    const isDisabled =
      state.status === CS.LOADING ||
      state.status === CS.SAVING_NEW ||
      state.status === CS.SAVING_EDIT ||
      state.status === CS.DELETING ||
      state.status === CS.CONFIRM_DEL;

    return isVisibleStatus || isDisabled
      ? [createPageActionButton(t(`${domainKey}.create_button`), handleNew, isDisabled)]
      : [];
  }, [state.status, t, domainKey, handleNew]);

  const pageTitle = useMemo(() => {
    if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
      return t(`${domainKey}.create`);
    }
    if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
      return t(`${domainKey}.edit`);
    }
    return config.pageTitleOverride ?? breadcrumb.label;
  }, [state.status, t, domainKey, breadcrumb.label, config.pageTitleOverride]);

  const baseListActions = useMemo(
    () => ({
      onEdit: handleEdit,
      onRemove: handleRemove,
      ...config.customHandlers,
    }),
    [handleEdit, handleRemove, config.customHandlers],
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
      handlers: {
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
      },
      text: {
        domain: domainKey.replace('domains.', ''),
        deleteTitle: t(`${domainKey}.delete_title`),
        deleteBody: getDeleteConfirmationContent(t, domainKey),
      },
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
      state.hasKanbanView,
      paginationState,
      currentPageSize,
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
      domain,
      t,
      domainKey,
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
