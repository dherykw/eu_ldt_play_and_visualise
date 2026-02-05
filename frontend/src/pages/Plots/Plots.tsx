// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import AddIcon from '@mui/icons-material/Add';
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
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import { PlotsFormData as PLFormData, PlotsModel as PLModel } from '../../models/plots.model';
import { IPlotDependencies } from '../../types/dependencies.types';
import DataList from './PlotsList';
import { PlotsFormAdapter } from './PlotsForm';
import PlotsFilter from './PlotsFilter';

type PLState = CrudState<PLModel, PLFormData>;
type PLAction = CrudAction<PLModel, PLFormData>;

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

  const localReducer: React.Reducer<PLState, PLAction> = crudReducer;
  const initialState: PLState = {
    ...getInitialState<PLModel, PLFormData>(CS.LOADING),
    viewMode: 'list',
    hasKanbanView: false,
  };

  const [plotState, dispatch] = useReducer(localReducer, initialState);
  const [plotCurrentFilters, setPlotCurrentFilters] = useState<IFilter[]>([]);
  const [plotShowFilters, setPlotShowFilters] = useState(false);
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
  } = useList<PLModel>(apiService, plotsPath, { filters: plotCurrentFilters });

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<PLFormData, PLModel>(apiService, plotsPath);

  useEffect(() => {
    if (plotState.status === CS.LOADING && plotState.isLoadingList) {
      setListTrigger(Date.now());
    }
  }, [plotState.status, plotState.isLoadingList, setListTrigger, plotCurrentFilters]);

  useEffect(() => {
    const act = getListAct<PLModel, PLFormData>(
      listHookLoading,
      listHookError,
      listHookData,
      plotState.status,
    );
    if (act) {
      dispatch(act.dispatchAct);
      if (act.error) {
        setListFetchError(act.error);
      }
    }
  }, [listHookData, listHookError, listHookLoading, dispatch, plotState.status]);

  useEffect(() => {
    const performMutation = async (): Promise<void> => {
      const cmd = getMutCmd<PLModel, PLFormData>(
        plotState.status,
        plotState.form,
        plotState.current,
        plotState.targetId,
      );
      if (!plotState.isMutating || !cmd) {
        return;
      }
      if (mutationTriggeredRef.current) {
        // Mutation already triggered by this effect, prevent duplicate call
        return;
      }
      mutationTriggeredRef.current = true; // Mark mutation as triggered

      if (cmd.type === 'create') {
        await create(cmd.args[0] as PLFormData);
      } else if (cmd.type === 'edit') {
        await update(cmd.args[0] as string, cmd.args[1] as PLFormData);
      } else if (cmd.type === 'delete') {
        await remove(cmd.args[0] as string);
      }
    };

    performMutation();
  }, [
    plotState.status,
    plotState.isMutating,
    plotState.form,
    plotState.current,
    plotState.targetId,
    create,
    update,
    remove,
  ]);

  useEffect(() => {
    const loadingFinished = !mutateHookLoading && prevMutateHookLoading.current === true;
    const hasError = plotState.isMutating && mutateHookError && !mutateHookLoading;
    const isNewError = mutateHookError && mutateHookError !== lastProcessedErrorRef.current;

    if (plotState.isMutating && (loadingFinished || (hasError && isNewError))) {
      const out = getMutOut<PLModel, PLFormData>(
        plotState.status,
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
  }, [plotState.isMutating, plotState.status, mutateHookLoading, mutateHookError, dispatch, t]);

  useEffect(() => {
    const loadErrorMsg = buildErrorMessage(listFetchError, t(`${domainKey}.load_error`), t);
    if (listFetchError) {
      setFormattedLoadError(loadErrorMsg);
    }

    const mutateErrorMsg = buildErrorMessage(operationError, t(`${domainKey}.mutate_error`), t);
    const deleteErrorMsg = buildErrorMessage(operationError, t(`${domainKey}.delete_error`), t);

    const newNotif = getNotifications({
      status: plotState.status,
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
        ...newNotif.map((snack) => ({ ...snack, id: Date.now().toString() })),
      ]);
    }

    if (successNotification) setSuccessNotification(null);
    if (operationError) setOperationError(null);
    if (listFetchError) setListFetchError(null);
  }, [
    plotState.status,
    t,
    successNotification,
    operationError,
    listFetchError,
    setActiveSnackbars,
  ]);

  useEffect(() => {
    if (shouldReload(plotState.status)) {
      const action: PLAction = { type: CAT.LOAD_REQ };
      dispatch(action);
    }
  }, [plotState.status, dispatch]);

  useEffect(() => {
    const plotsPathUrl = `/dataLayers/${dataLayerId}/plots`;

    const plotsCrumbs = getCrumbCfg(
      plotState.status,
      {
        label: t(BREADCRUMBS.PLOTS.label),
        path: plotsPathUrl,
      },
      t(`${domainKey}.create`),
      t(`${domainKey}.edit`),
    );

    const fullCrumbs = [
      {
        label: t(BREADCRUMBS.DATALAYERS.label),
        path: BREADCRUMBS.DATALAYERS.path,
      },
      {
        label: dataLayerName,
        path: BREADCRUMBS.DATALAYERS.path,
      },
      ...plotsCrumbs,
    ];

    setBreadcrumbs(fullCrumbs);
  }, [plotState.status, setBreadcrumbs, dataLayerName, dataLayerId, t]);

  useEffect(() => {
    setListTrigger(Date.now());
  }, [plotCurrentFilters]);

  const handleFiltersChange = (filters: IFilter[]): void => {
    setPlotCurrentFilters(filters);
  };

  const handleToggleFilters = (): void => {
    setPlotShowFilters((prev) => !prev);
  };

  const handleNewPlots = useCallback((): void => {
    const action: PLAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditPlots = useCallback(
    (record: PLModel): void => {
      const action: PLAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handleSavePlots = useCallback(
    (formData: PLFormData): void => {
      const formUpdateAction: PLAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(formUpdateAction);
      if (plotState.current?.id) {
        const saveEditAction: PLAction = { type: CAT.SAVE_EDIT_REQ };
        dispatch(saveEditAction);
      } else {
        const saveNewAction: PLAction = { type: CAT.SAVE_NEW_REQ };
        dispatch(saveNewAction);
      }
    },
    [dispatch, plotState.current],
  );

  const handleFormChange = useCallback(
    (formData: PLFormData): void => {
      const action: PLAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(action);
    },
    [dispatch],
  );

  const handleCloseMutationPanel = useCallback((): void => {
    const action: PLAction = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, [dispatch]);

  const handleRemovePlots = useCallback(
    async (record: PLModel): Promise<void> => {
      try {
        const result = await apiService.request<{
          hasDependencies: boolean;
          dependencies: IPlotDependencies | null;
        }>(`dataLayers/${dataLayerId}/plots/${record.id}/check-dependencies`, 'GET');

        const action: PLAction = {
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
    [apiService, dataLayerId, dispatch, t],
  );

  const handleConfirmRemove = useCallback((): void => {
    const action: PLAction = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleCancelRemove = useCallback((): void => {
    const action: PLAction = { type: CAT.DELETE_CONFIRM_CANCEL };
    dispatch(action);
  }, [dispatch]);

  const uiFlags = useMemo(() => {
    const params = {
      opStatus: plotState.status,
      userWantsFilters: plotShowFilters,
      hasLoadError: !!listHookError,
      itemCount: plotState.items.length,
      hasFilterComponent: true,
      hasFormComponent: true,
      viewMode: plotState.viewMode,
      hasKanbanView: plotState.hasKanbanView,
    };
    return getShowUI(params);
  }, [
    plotState.status,
    plotShowFilters,
    listHookError,
    plotState.items.length,
    plotState.viewMode,
    plotState.hasKanbanView,
  ]);

  const pageActions = useCallback((): CrudViewProps<PLModel, PLFormData>['pageActions'] => {
    const result: CrudViewProps<PLModel, PLFormData>['pageActions'] = [];
    const isStatusEmptyView = plotState.status === CS.EMPTY_VIEW;
    const isStatusListView = plotState.status === CS.LIST_VIEW;
    const isStatusLoadError = plotState.status === CS.LOAD_ERROR;
    const isVisibleAndActive = isStatusEmptyView || isStatusListView || isStatusLoadError;
    const isLoading = plotState.status === CS.LOADING;
    const isSaving = plotState.status === CS.SAVING_NEW || plotState.status === CS.SAVING_EDIT;
    const isDeleting = plotState.status === CS.DELETING;
    const isConfirmDel = plotState.status === CS.CONFIRM_DEL;
    const isVisibleAndDisabled = isLoading || isSaving || isDeleting || isConfirmDel;
    if (isVisibleAndActive || isVisibleAndDisabled) {
      result.push({
        ...createPageActionButton(
          t(`${domainKey}.create_button`),
          handleNewPlots,
          isVisibleAndDisabled,
        ),
        startIcon: <AddIcon />,
      });
    }
    return result;
  }, [t, handleNewPlots, plotState.status]);

  let pageTitle = t('domains.plots.home', { dataLayerName });
  if (plotState.status === CS.FORM_NEW || plotState.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if (plotState.status === CS.FORM_EDIT || plotState.status === CS.EDIT_ERROR) {
    pageTitle = t(`${domainKey}.edit`);
  }

  const plotViewProps: CrudViewProps<PLModel, PLFormData> = {
    components: {
      Filters: PlotsFilter,
      List: DataList,
      FormComponent: PlotsFormAdapter,
    },
    uiFlags,
    pageTitle,
    pageActions: pageActions(),
    activeSnackbars,
    listHookError: listHookError as { code?: string; message?: string } | null,
    items: plotState.items,
    currentRecord: plotState.current as PLModel | null,
    currentFilters: plotCurrentFilters,
    isMutating: plotState.isMutating,
    dependencies: plotState.dependencies,
    activeView: plotState.viewMode,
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
        onRemove: (record: PLModel): void => {
          handleRemovePlots(record);
        },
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
    <DataLayerIdProvider initialDataLayerId={dataLayerId ?? null}>
      <CrudView
        components={plotViewProps.components}
        uiFlags={plotViewProps.uiFlags}
        pageTitle={plotViewProps.pageTitle}
        pageActions={plotViewProps.pageActions}
        activeSnackbars={plotViewProps.activeSnackbars}
        listHookError={plotViewProps.listHookError}
        loadErrorMessage={formattedLoadError}
        items={plotViewProps.items}
        currentRecord={plotViewProps.currentRecord}
        currentFilters={plotViewProps.currentFilters}
        isMutating={plotViewProps.isMutating}
        dependencies={plotViewProps.dependencies}
        activeView={plotViewProps.activeView}
        handlers={plotViewProps.handlers}
        text={plotViewProps.text}
        t={plotViewProps.t}
      />
    </DataLayerIdProvider>
  );
};

export default Plots;
