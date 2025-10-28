import { ReactElement, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'react-router-dom';
import type { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import { IFilter } from '../../config/interfaces';
import { BREADCRUMBS } from '../../config/routes.const';
import { useApiService } from '../../context/ApiServiceContext';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { DataLayerIdProvider } from '../../context/DataLayerIdContext';
import {
  getCrumbCfg,
  getErrSnack,
  getListAct,
  getMutCmd,
  getMutOut,
  getNotifications,
  shouldReload,
} from '../../crud/crud.utils';
import {
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  crudReducer,
  CrudState,
  CRUD_STATE as CS,
  getInitialState,
} from '../../crud/crudReducer';
import type { CrudViewProps, MutationsProps } from '../../crud/CrudView';
import CrudView from '../../crud/CrudView';
import { getShowUI } from '../../crud/getShowUI';
import SearchFilter from '../../crud/SearchFilter';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import { PlotsFormData as DSFormData, PlotsModel as DSModel } from '../../models/plots.model';
import DataList from './PlotsList';
import MunMutations from './PlotsMutations';

type DSState = CrudState<DSModel, DSFormData>;
type DSAction = CrudAction<DSModel, DSFormData>;

const DOMAIN = 'plots';
const domainKey = `domains.${DOMAIN}`;

const Plots = function PlotsComponent(): ReactElement {
  const { dataLayerId } = useParams();
  const location = useLocation();

  const dataLayerName = location.state?.dataLayerName;

  const plotsPath = `dataLayers/${dataLayerId}/plots`;

  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();

  const localReducer: React.Reducer<DSState, DSAction> = crudReducer;
  const initialState: DSState = {
    ...getInitialState<DSModel, DSFormData>(CS.LOADING),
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
  const [activeSnackbars, setActiveSnackbars] = useState<(PVSnackbarProps & { id: string })[]>([]);

  const prevMutateHookLoading = useRef<boolean | undefined>(undefined);
  const mutationTriggeredRef = useRef(false);

  const {
    data: listHookData,
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<DSModel>(apiService, plotsPath, { filters: currentFilters });

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<DSFormData, DSModel>(apiService, plotsPath);

  useEffect(() => {
    if (state.status === CS.LOADING && state.isLoadingList) {
      setListTrigger(Date.now());
    }
  }, [state.status, state.isLoadingList, setListTrigger, currentFilters]);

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
  }, [listHookData, listHookError, listHookLoading, dispatch, state.status]);

  useEffect(() => {
    const performMutation = async (): Promise<void> => {
      const cmd = getMutCmd<DSModel, DSFormData>(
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
        await create(cmd.args[0] as DSFormData);
      } else if (cmd.type === 'edit') {
        await update(cmd.args[0] as string, cmd.args[1] as DSFormData);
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
    if (state.isMutating && !mutateHookLoading && prevMutateHookLoading.current === true) {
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
        if (out.snack) {
          setSuccessNotification(out.snack);
        }
        if (out.error) {
          setOperationError(out.error);
        }
      }
      mutationTriggeredRef.current = false; // Reset the flag after mutation completes
    }
    prevMutateHookLoading.current = mutateHookLoading;
  }, [state.isMutating, state.status, mutateHookLoading, mutateHookError, dispatch, t]);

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
        ...newNotif.map((snack) => ({ ...snack, id: Date.now().toString() + Math.random() })),
      ]);
    }

    if (successNotification) setSuccessNotification(null);
    if (operationError) setOperationError(null);
    if (listFetchError) setListFetchError(null);
  }, [state.status, t, successNotification, operationError, listFetchError, setActiveSnackbars]);

  useEffect(() => {
    if (shouldReload(state.status)) {
      const action: DSAction = { type: CAT.LOAD_REQ };
      dispatch(action);
    }
  }, [state.status, dispatch]);

  useEffect(() => {
    const plotsCrumbs = getCrumbCfg(
      state.status,
      BREADCRUMBS.PLOTS,
      `${domainKey}.create`,
      `${domainKey}.edit`,
    );

    const fullCrumbs = [
      BREADCRUMBS.DATALAYERS,
      {
        label: dataLayerName,
        path: BREADCRUMBS.DATALAYERS.path,
      },
      ...plotsCrumbs,
    ];

    setBreadcrumbs(fullCrumbs);
  }, [state.status, setBreadcrumbs, dataLayerName, dataLayerId, t]);

  useEffect(() => {
    setListTrigger(Date.now());
  }, [currentFilters]);

  const handleFiltersChange = (filters: IFilter[]): void => {
    setCurrentFilters(filters);
  };

  const handleToggleFilters = (): void => {
    setShowFilters((prev) => !prev);
  };

  const handleNewPlots = useCallback((): void => {
    const action: DSAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditPlots = useCallback(
    (record: DSModel): void => {
      const action: DSAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handleSavePlots = useCallback(
    (formData: DSFormData): void => {
      const formUpdateAction: DSAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(formUpdateAction);
      if (state.current && state.current.id) {
        const saveEditAction: DSAction = { type: CAT.SAVE_EDIT_REQ };
        dispatch(saveEditAction);
      } else {
        const saveNewAction: DSAction = { type: CAT.SAVE_NEW_REQ };
        dispatch(saveNewAction);
      }
    },
    [dispatch, state.current],
  );

  const handleFormChange = useCallback(
    (formData: DSFormData): void => {
      const action: DSAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(action);
    },
    [dispatch],
  );

  const handleCloseMutationPanel = useCallback((): void => {
    const action: DSAction = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, [dispatch]);

  const handleRemovePlots = useCallback(
    (record: DSModel): void => {
      const action: DSAction = { type: CAT.DELETE_CONFIRM_REQ, payload: { id: record.id } };
      dispatch(action);
    },
    [dispatch],
  );

  const handleConfirmRemove = useCallback((): void => {
    const action: DSAction = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleCancelRemove = useCallback((): void => {
    const action: DSAction = { type: CAT.DELETE_CONFIRM_CANCEL };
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

  const pageActions = useCallback((): CrudViewProps<DSModel, DSFormData>['pageActions'] => {
    const result: CrudViewProps<DSModel, DSFormData>['pageActions'] = [];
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
        label: t(`${domainKey}.create`),
        onClick: handleNewPlots,
        variant: 'contained',
        color: 'primary',
        disabled: isVisibleAndDisabled,
        sx: { opacity: isVisibleAndDisabled ? 0.5 : 1 },
      });
    }
    return result;
  }, [t, handleNewPlots, state.status]);

  let pageTitle = t('domains.plots.home', { dataLayerName });
  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
    pageTitle = t(`${domainKey}.edit`);
  }

  const crudViewProps: CrudViewProps<DSModel, DSFormData> = {
    components: {
      Filters: SearchFilter,
      List: DataList,
      Mutations: MunMutations as React.ComponentType<MutationsProps<DSModel, DSFormData>>,
    },
    uiFlags,
    pageTitle,
    pageActions: pageActions(),
    activeSnackbars,
    listHookError: listHookError as { code?: string; message?: string } | null,
    items: state.items,
    currentRecord: state.current as DSModel | null,
    currentFilters,
    isMutating: state.isMutating,
    activeView: state.viewMode,
    handlers: {
      onToggleFilters: handleToggleFilters,
      onFiltersChange: handleFiltersChange,
      onNew: handleNewPlots,
      onSave: handleSavePlots,
      onFormChange: handleFormChange,
      onClosePanel: handleCloseMutationPanel,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      listActions: {
        onEdit: handleEditPlots,
        onRemove: handleRemovePlots,
      },
    },
    text: {
      domain: DOMAIN,
      deleteTitle: t(`${domainKey}.delete_title`),
      deleteBody: t(`${domainKey}.delete_body`),
    },
    t,
  };

  return (
    <DataLayerIdProvider initialDataLayerId={dataLayerId ?? null}>
      <CrudView
        components={crudViewProps.components}
        uiFlags={crudViewProps.uiFlags}
        pageTitle={crudViewProps.pageTitle}
        pageActions={crudViewProps.pageActions}
        activeSnackbars={crudViewProps.activeSnackbars}
        listHookError={crudViewProps.listHookError}
        items={crudViewProps.items}
        currentRecord={crudViewProps.currentRecord}
        currentFilters={crudViewProps.currentFilters}
        isMutating={crudViewProps.isMutating}
        activeView={crudViewProps.activeView}
        handlers={crudViewProps.handlers}
        text={crudViewProps.text}
        t={crudViewProps.t}
      />
    </DataLayerIdProvider>
  );
};

export default Plots;
