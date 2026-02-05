// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AddIcon from '@mui/icons-material/Add';
import { ReactElement, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import { IFilter } from '../../config/interfaces';
import { BREADCRUMBS } from '../../config/routes.const';
import { useApiService } from '../../context/ApiServiceContext';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import {
  getCrumbCfg,
  getErrSnack,
  getListAct,
  getMutCmd,
  getMutOut,
  getNotifications,
  shouldReload,
  createPageActionButton,
  buildErrorMessage,
} from '../../crud/crud.utils';
import { getDeleteConfirmationContent } from '../../crud/crudDelete.utils';
import {
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  crudReducer,
  CrudState,
  CRUD_STATE as CS,
  getInitialState,
} from '../../crud/crudReducer';
import type { CrudViewProps } from '../../crud/CrudView';
import CrudView from '../../crud/CrudView';
import { getShowUI } from '../../crud/getShowUI';
import DataLayersFilter from './DataLayersFilter';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import { DataLayersFormData, DataLayerModel as DLModel } from '../../models/dataLayers.model';
import { IDataLayer } from '../../types/dependencies.types';
import { DataLayersFormAdapter } from './DataLayersForm';
import DataList from './DataLayersList';

type DLState = CrudState<DLModel, DataLayersFormData>;
type DLAction = CrudAction<DLModel, DataLayersFormData>;

const DOMAIN = 'dataLayers';
const domainKey = `domains.${DOMAIN}`;

const DataLayers = function DataLayersComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const navigate = useNavigate();

  const localReducer: React.Reducer<DLState, DLAction> = crudReducer;
  const initialState: DLState = {
    ...getInitialState<DLModel, DataLayersFormData>(CS.LOADING),
    viewMode: 'list',
    hasKanbanView: false,
  };

  const [state, dispatch] = useReducer(localReducer, initialState);
  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);
  const [showFilters, setShowFilters] = useState(false);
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
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<DLModel>(apiService, DOMAIN, { filters: currentFilters });

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<DataLayersFormData, DLModel>(apiService, DOMAIN);

  useEffect(() => {
    if (state.status === CS.LOADING && state.isLoadingList) {
      setListTrigger(Date.now());
    }
  }, [state.status, state.isLoadingList, setListTrigger, currentFilters]);

  useEffect(() => {
    const act = getListAct<DLModel, DataLayersFormData>(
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
  }, [listHookData, listHookError, listHookLoading, dispatch, state.status]);

  useEffect(() => {
    const performMutation = async (): Promise<void> => {
      const cmd = getMutCmd<DLModel, DataLayersFormData>(
        state.status,
        state.form,
        state.current,
        state.targetId,
      );
      if (!state.isMutating || !cmd) {
        return;
      }
      if (mutationTriggeredRef.current) {
        // Mutation already triggered by this effect, prevent duplicate call
        return;
      }
      mutationTriggeredRef.current = true; // Mark mutation as triggered

      if (cmd.type === 'create') {
        await create(cmd.args[0] as DataLayersFormData);
      } else if (cmd.type === 'edit') {
        await update(cmd.args[0] as string, cmd.args[1] as DataLayersFormData);
      } else if (cmd.type === 'delete') {
        await remove(cmd.args[0] as string);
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

  useEffect(() => {
    const loadingFinished = !mutateHookLoading && prevMutateHookLoading.current === true;
    const hasError = state.isMutating && mutateHookError && !mutateHookLoading;
    const isNewError = mutateHookError && mutateHookError !== lastProcessedErrorRef.current;

    if (state.isMutating && (loadingFinished || (hasError && isNewError))) {
      const out = getMutOut<DLModel, DataLayersFormData>(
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
        if (out.snack) {
          setSuccessNotification(out.snack);
        }
        if (out.error) {
          setOperationError(out.error);
          lastProcessedErrorRef.current = mutateHookError;
        }
      }
      mutationTriggeredRef.current = false;
    }
    prevMutateHookLoading.current = mutateHookLoading;
  }, [state.isMutating, state.status, mutateHookLoading, mutateHookError, dispatch, t]);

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
        ...newNotif.map((snack) => ({ ...snack, id: String(Date.now()) })),
      ]);
    }

    if (successNotification) setSuccessNotification(null);
    if (operationError) setOperationError(null);
    if (listFetchError) setListFetchError(null);
  }, [state.status, t, successNotification, operationError, listFetchError, setActiveSnackbars]);

  useEffect(() => {
    if (shouldReload(state.status)) {
      const action: DLAction = { type: CAT.LOAD_REQ };
      dispatch(action);
    }
  }, [state.status, dispatch]);

  useEffect(() => {
    setBreadcrumbs(
      getCrumbCfg(
        state.status,
        {
          label: t(BREADCRUMBS.DATALAYERS.label),
          path: BREADCRUMBS.DATALAYERS.path,
        },
        t(`${domainKey}.create`),
        t(`${domainKey}.edit`),
      ),
    );
  }, [state.status, setBreadcrumbs, t]);

  useEffect(() => {
    setListTrigger(Date.now());
  }, [currentFilters]);

  const handleFiltersChange = (filters: IFilter[]): void => {
    setCurrentFilters(filters);
  };

  const handleToggleFilters = (): void => {
    setShowFilters((prev) => !prev);
  };

  const handleNewDataLayers = useCallback((): void => {
    const action: DLAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditDataLayers = useCallback(
    (record: DLModel): void => {
      const action: DLAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handlePlotsDataLayers = useCallback(
    (record: DLModel): void => {
      navigate(`/dataLayers/${record.id}/plots`, { state: { dataLayerName: record.name } });
    },
    [navigate],
  );

  const handleSaveDataLayers = useCallback(
    (formData: DataLayersFormData): void => {
      const formUpdateAction: DLAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(formUpdateAction);
      if (state.current?.id) {
        const saveEditAction: DLAction = { type: CAT.SAVE_EDIT_REQ };
        dispatch(saveEditAction);
      } else {
        const saveNewAction: DLAction = { type: CAT.SAVE_NEW_REQ };
        dispatch(saveNewAction);
      }
    },
    [dispatch, state.current],
  );

  const handleFormChange = useCallback(
    (formData: DataLayersFormData): void => {
      const action: DLAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(action);
    },
    [dispatch],
  );

  const handleCloseMutationPanel = useCallback((): void => {
    const action: DLAction = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, [dispatch]);

  const handleRemoveDataLayers = useCallback(
    async (record: DLModel): Promise<void> => {
      try {
        const result = await apiService.request<{
          hasDependencies: boolean;
          dependencies: IDataLayer | null;
        }>(`dataLayers/${record.id}/check-dependencies`, 'GET');

        const action: DLAction = {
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
    [apiService, dispatch, t],
  );

  const handleConfirmRemove = useCallback((): void => {
    const action: DLAction = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleCancelRemove = useCallback((): void => {
    const action: DLAction = { type: CAT.DELETE_CONFIRM_CANCEL };
    dispatch(action);
  }, [dispatch]);

  const uiFlags = useMemo(() => {
    const params = {
      opStatus: state.status,
      userWantsFilters: showFilters,
      hasLoadError: !!listHookError,
      itemCount: state.items.length,
      hasFilterComponent: true,
      hasFormComponent: true,
      viewMode: state.viewMode,
      hasKanbanView: state.hasKanbanView,
    };
    return getShowUI(params);
  }, [
    state.status,
    showFilters,
    listHookError,
    state.items.length,
    state.viewMode,
    state.hasKanbanView,
  ]);

  const pageActions = useCallback((): CrudViewProps<DLModel, DataLayersFormData>['pageActions'] => {
    const result: CrudViewProps<DLModel, DataLayersFormData>['pageActions'] = [];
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
      result.push({
        ...createPageActionButton(
          t(`${domainKey}.create_button`),
          handleNewDataLayers,
          isVisibleAndDisabled,
        ),
        startIcon: <AddIcon />,
      });
    }
    return result;
  }, [t, handleNewDataLayers, state.status]);

  let pageTitle = t(BREADCRUMBS.DATALAYERS.label);
  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
    pageTitle = t(`${domainKey}.edit`);
  }

  const crudViewProps: CrudViewProps<DLModel, DataLayersFormData> = {
    components: {
      Filters: DataLayersFilter,
      List: DataList,
      FormComponent: DataLayersFormAdapter,
    },
    uiFlags,
    pageTitle,
    pageActions: pageActions(),
    activeSnackbars,
    listHookError: listHookError as { code?: string; message?: string } | null,
    items: state.items,
    currentRecord: state.current as DLModel | null,
    currentFilters,
    isMutating: state.isMutating,
    dependencies: state.dependencies,
    activeView: state.viewMode,
    handlers: {
      onToggleFilters: handleToggleFilters,
      onFiltersChange: handleFiltersChange,
      onNew: handleNewDataLayers,
      onSave: handleSaveDataLayers,
      onFormChange: handleFormChange,
      onClosePanel: handleCloseMutationPanel,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      listActions: {
        onEdit: handleEditDataLayers,
        onRemove: (record: DLModel): void => {
          handleRemoveDataLayers(record);
        },
        onPlots: handlePlotsDataLayers,
      },
    },
    text: {
      domain: DOMAIN,
      deleteTitle: t(`${domainKey}.delete_title`),
      deleteBody: getDeleteConfirmationContent(t, domainKey),
    },
    t,
  };

  return (
    <CrudView
      components={crudViewProps.components}
      uiFlags={crudViewProps.uiFlags}
      pageTitle={crudViewProps.pageTitle}
      pageActions={crudViewProps.pageActions}
      activeSnackbars={crudViewProps.activeSnackbars}
      listHookError={crudViewProps.listHookError}
      loadErrorMessage={formattedLoadError}
      items={crudViewProps.items}
      currentRecord={crudViewProps.currentRecord}
      currentFilters={crudViewProps.currentFilters}
      isMutating={crudViewProps.isMutating}
      dependencies={crudViewProps.dependencies}
      activeView={crudViewProps.activeView}
      handlers={crudViewProps.handlers}
      text={crudViewProps.text}
      t={crudViewProps.t}
    />
  );
};

export default DataLayers;
