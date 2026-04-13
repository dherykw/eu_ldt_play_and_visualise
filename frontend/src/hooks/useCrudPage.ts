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
  CrudAction,
  crudReducer,
  CrudState,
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

  const localReducer: React.Reducer<
    CrudState<TModel, TFormData>,
    CrudAction<TModel, TFormData>
  > = crudReducer;

  const initialState: CrudState<TModel, TFormData> = {
    ...getInitialState<TModel, TFormData>(CS.LOADING),
    viewMode: viewMode ?? 'list',
    hasKanbanView: hasKanbanView ?? false,
    ...(!recordLoader ? {} : { isLoadingList: false }),
  };

  const [state, dispatch] = useReducer(localReducer, initialState);
  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);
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

  // Trigger list data fetch
  useEffect(() => {
    if (state.status === CS.LOADING && state.isLoadingList) {
      if (recordLoader) {
        navigate(breadcrumb.path);
        return;
      }
      setListTrigger(Date.now());
    }
  }, [state.status, state.isLoadingList, recordLoader, breadcrumb.path, navigate, setListTrigger]);

  useEffect(() => {
    if (recordLoader) {
      return;
    }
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
  }, [listHookData, listHookError, listHookLoading, state.status, recordLoader]);

  // Execute CRUD mutations (create/update/delete)
  useEffect(() => {
    const performMutation = async (): Promise<void> => {
      const cmd = getMutCmd<TModel, TFormData>(
        state.status,
        state.form,
        state.current,
        state.targetId,
      );
      if (!state.isMutating || !cmd) {
        return;
      }
      if (mutationTriggeredRef.current) {
        return;
      }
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

  // Handle error messages and success notifications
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
        ...newNotif.map((snack: PVSnackbarProps) => ({ ...snack, id: String(Date.now()) })),
      ]);
    }

    if (successNotification) setSuccessNotification(null);
    if (operationError) setOperationError(null);
    if (listFetchError) setListFetchError(null);
  }, [state.status, t, successNotification, operationError, listFetchError, domainKey]);

  // Reload list when needed after mutations
  useEffect(() => {
    if (shouldReload(state.status)) {
      const action: CrudAction<TModel, TFormData> = { type: CAT.LOAD_REQ };
      dispatch(action);
    }
  }, [state.status]);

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

  // Refresh list when filters change
  useEffect(() => {
    setListTrigger(Date.now());
  }, [currentFilters, setListTrigger]);

  // Load record by ID when recordLoader is provided
  useEffect(() => {
    const loadRecordById = async (): Promise<void> => {
      if (recordLoader && state.status === CS.LOADING && !state.isLoadingList) {
        try {
          const record = await recordLoader.loadById(recordLoader.recordId);
          const action: CrudAction<TModel, TFormData> = {
            type: CAT.VIEW_FORM_REQ,
            payload: record,
          };
          dispatch(action);
        } catch {
          recordLoader.onNotFound();
        }
      }
    };

    loadRecordById();
  }, [recordLoader, state.status, state.isLoadingList]);

  // Handlers for user actions
  const handleFiltersChange = useCallback((filters: IFilter[]): void => {
    setCurrentFilters(filters);
  }, []);

  const handleNew = useCallback((): void => {
    const action: CrudAction<TModel, TFormData> = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, []);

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
        const errorMessage = buildErrorMessage(error, t(`${domainKey}.load_error`), t);
        setActiveSnackbars((prevSnackbars) => [
          ...prevSnackbars,
          { message: errorMessage, severity: 'error' as const, id: String(Date.now()) },
        ]);
      }
    },
    [apiService, domain, t, domainKey],
  );

  const handleSave = useCallback(
    (formData: TFormData): void => {
      const formUpdateAction: CrudAction<TModel, TFormData> = {
        type: CAT.FORM_UPDATE,
        payload: formData,
      };
      dispatch(formUpdateAction);
      if (state.current?.id) {
        const saveEditAction: CrudAction<TModel, TFormData> = { type: CAT.SAVE_EDIT_REQ };
        dispatch(saveEditAction);
      } else {
        const saveNewAction: CrudAction<TModel, TFormData> = { type: CAT.SAVE_NEW_REQ };
        dispatch(saveNewAction);
      }
    },
    [state.current],
  );

  const handleFormChange = useCallback((formData: TFormData): void => {
    const action: CrudAction<TModel, TFormData> = { type: CAT.FORM_UPDATE, payload: formData };
    dispatch(action);
  }, []);

  const handleCloseMutationPanel = useCallback((): void => {
    const action: CrudAction<TModel, TFormData> = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, []);

  const handleRemove = useCallback(
    async (record: TModel): Promise<void> => {
      try {
        const result = await apiService.request<{
          hasDependencies: boolean;
          dependencies: DependencyResponse | null;
        }>(`${domain}/${record.id}/check-dependencies`, 'GET');

        const action: CrudAction<TModel, TFormData> = {
          type: CAT.DELETE_CONFIRM_REQ,
          payload: {
            id: record.id,
            record,
            dependencies: result.dependencies,
          },
        };
        dispatch(action);
      } catch (error) {
        const errorMessage = buildErrorMessage(error, t(`${domainKey}.delete_error`), t);
        setActiveSnackbars((prevSnackbars) => [
          ...prevSnackbars,
          { message: errorMessage, severity: 'error' as const, id: String(Date.now()) },
        ]);
      }
    },
    [apiService, t, domain, domainKey],
  );

  const handleConfirmRemove = useCallback((): void => {
    const action: CrudAction<TModel, TFormData> = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, []);

  const handleCancelRemove = useCallback((): void => {
    const action: CrudAction<TModel, TFormData> = { type: CAT.DELETE_CONFIRM_CANCEL };
    dispatch(action);
  }, []);

  const handleToggleView = useCallback((): void => {
    const action: CrudAction<TModel, TFormData> = { type: CAT.TOGGLE_VIEW };
    dispatch(action);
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
    const result = [];
    const isStatusEmptyView = state.status === CS.EMPTY_VIEW;
    const isStatusListView = state.status === CS.LIST_VIEW;
    const isStatusLoadError = state.status === CS.LOAD_ERROR;
    const isVisibleAndActive = isStatusEmptyView || isStatusListView || isStatusLoadError;
    const isLoading = state.status === CS.LOADING;
    const isSaving = state.status === CS.SAVING_NEW || state.status === CS.SAVING_EDIT;
    const isDeleting = state.status === CS.DELETING;
    const isConfirmDel = state.status === CS.CONFIRM_DEL;
    const isVisibleAndDisabled = isLoading || isSaving || isDeleting || isConfirmDel;
    if (isVisibleAndActive || isVisibleAndDisabled) {
      result.push(
        createPageActionButton(t(`${domainKey}.create_button`), handleNew, isVisibleAndDisabled),
      );
    }
    return result;
  }, [t, handleNew, state.status, domainKey]);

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
