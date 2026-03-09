// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import AddIcon from '@mui/icons-material/Add';
import { ReactElement, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import MapGrid from '../../components/KanbanView/MapGrid';
import type { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import { IFilter } from '../../config/interfaces';
import { BREADCRUMBS } from '../../config/routes.const';
import { useApiService } from '../../context/ApiServiceContext';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { useReadOnly } from '../../context/ReadOnlyContext';
import {
  buildErrorMessage,
  createPageActionButton,
  getCrumbCfg,
  getErrSnack,
  getListAct,
  getMutCmd,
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
import type { CrudViewProps, ListProps } from '../../crud/CrudView';
import CrudView from '../../crud/CrudView';
import { getShowUI } from '../../crud/getShowUI';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import { useMutationCompletion } from '../../hooks/useMutationCompletion';
import { MapLayer, MapPlot, MapsFormData, MapsModel as MPModel } from '../../models/maps.model';
import { IMapDependencies } from '../../types/dependencies.types';
import { useNavigateAfterLoading } from './hooks/useNavigateAfterLoading';
import MapsFilter from './MapsFilter';
import { MapsFormAdapter } from './MapsForms/MapsForm';
import DataList from './MapsList';

interface MapGridItem {
  id: string;
  name: string;
  description?: string;
  scope?: string;
  style_url?: string;
  imageUrl?: string;
  layers?: MapLayer[];
  plots?: MapPlot[];
}

type MPState = CrudState<MPModel, MapsFormData>;
type MPAction = CrudAction<MPModel, MapsFormData>;

const DOMAIN = 'maps';
const domainKey = `domains.${DOMAIN}`;

const Maps = function MapsComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const { id } = useParams();
  const navigate = useNavigate();
  const { isReadOnly, setIsReadOnly } = useReadOnly();

  const localReducer: React.Reducer<MPState, MPAction> = crudReducer;
  const initialState: MPState = {
    ...getInitialState<MPModel, MapsFormData>(CS.LOADING),
    viewMode: 'kanban',
    hasKanbanView: true,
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
  const latestFormDataRef = useRef<MapsFormData | undefined>(undefined);
  const lastProcessedErrorRef = useRef<unknown>(null);
  const navigateAfterSaveRef = useRef(false);

  const {
    data: listHookData,
    pagination,
    handlePageChange,
    handlePageSizeChange,
    currentPageSize,
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<MPModel>(
    apiService,
    DOMAIN,
    { filters: currentFilters },
    {
      enableServerPagination: true,
      initialPage: 1,
      initialPageSize: 10,
      trigger: id ? 0 : undefined,
    },
  );

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<MapsFormData, MPModel>(apiService, DOMAIN);

  useNavigateAfterLoading({
    status: state.status,
    isLoadingList: state.isLoadingList,
    navigateAfterSaveRef,
    setListTrigger,
    navigate,
  });

  useEffect(() => {
    if (id) return;
    const act = getListAct<MPModel, MapsFormData>(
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
  }, [listHookData, listHookError, listHookLoading, dispatch, state.status, id]);

  useEffect(() => {
    const performMutation = async (): Promise<void> => {
      const cmd = getMutCmd<MPModel, MapsFormData>(
        state.status,
        latestFormDataRef.current,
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
        await create(cmd.args[0] as MapsFormData);
      } else if (cmd.type === 'edit') {
        await update(cmd.args[0] as string, cmd.args[1] as MapsFormData);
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

  useMutationCompletion<MPModel, MapsFormData>({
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
    successMessages: {
      create: t(`${domainKey}.create_success`),
      edit: t(`${domainKey}.edit_success`),
      delete: t(`${domainKey}.delete_success`),
    },
  });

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
      const action: MPAction = { type: CAT.LOAD_REQ };
      dispatch(action);
    }
  }, [state.status, dispatch]);

  useEffect(() => {
    setBreadcrumbs(
      getCrumbCfg(
        state.status,
        {
          label: t(BREADCRUMBS.MAPS.label),
          path: BREADCRUMBS.MAPS.path,
        },
        t(`${domainKey}.create`),
        t(`${domainKey}.edit`),
        isReadOnly ? t(`${domainKey}.view`) : undefined,
      ),
    );
  }, [state.status, setBreadcrumbs, t, isReadOnly]);

  useEffect(() => {
    if (!id) {
      setListTrigger(Date.now());
    }
  }, [currentFilters, id, setListTrigger]);

  const handleFiltersChange = (filters: IFilter[]): void => {
    setCurrentFilters(filters);
  };

  const handleNewMaps = useCallback((): void => {
    const action: MPAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditMaps = useCallback(
    (record: MPModel): void => {
      const action: MPAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handleReportsMap = useCallback(
    (record: MPModel): void => {
      navigate(`/maps_visualisation/${record.id}/reports`);
    },
    [navigate],
  );

  const handleSaveMaps = useCallback(
    (formData: MapsFormData): void => {
      latestFormDataRef.current = formData;
      const formUpdateAction: MPAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(formUpdateAction);
      if (state.current?.id) {
        if (id) {
          navigateAfterSaveRef.current = true;
        }
        const saveEditAction: MPAction = { type: CAT.SAVE_EDIT_REQ };
        dispatch(saveEditAction);
      } else {
        const saveNewAction: MPAction = { type: CAT.SAVE_NEW_REQ };
        dispatch(saveNewAction);
      }
    },
    [dispatch, state.current, id],
  );

  const handleFormChange = useCallback(
    (formData: MapsFormData): void => {
      const action: MPAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(action);
    },
    [dispatch],
  );

  const handleCloseMutationPanel = useCallback((): void => {
    const action: MPAction = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, [dispatch]);

  const handleRemoveMaps = useCallback(
    async (record: MPModel): Promise<void> => {
      try {
        const result = await apiService.request<{
          hasDependencies: boolean;
          dependencies: IMapDependencies | null;
        }>(`maps/${record.id}/check-dependencies`, 'GET');

        const action: MPAction = {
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
    const action: MPAction = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleCancelRemove = useCallback((): void => {
    const action: MPAction = { type: CAT.DELETE_CONFIRM_CANCEL };
    dispatch(action);
  }, [dispatch]);

  useEffect(() => {
    const fetchMapById = async () => {
      if (id && state.status === CS.LOADING) {
        try {
          const record = await apiService.request<MPModel>(`maps/${id}`, 'GET');
          setIsReadOnly(true);
          dispatch({ type: CAT.LOAD_OK, payload: [record] });
          handleEditMaps(record);
        } catch {
          navigate('/404');
        }
      } else if (!id) {
        setIsReadOnly(false);
      }
    };

    fetchMapById();
  }, [id, state.status, handleEditMaps, navigate, setIsReadOnly, apiService]);

  const uiFlags = useMemo(() => {
    const params = {
      opStatus: state.status,
      userWantsFilters: state.items.length > 0 || currentFilters.length > 0,
      hasLoadError: !!listHookError,
      itemCount: state.items.length,
      hasFilterComponent: true,
      hasFormComponent: true,
      viewMode: state.viewMode,
      hasKanbanView: state.hasKanbanView,
      showFiltersInKanban: true,
    };
    return getShowUI(params);
  }, [
    state.status,
    listHookError,
    state.items.length,
    currentFilters.length,
    state.viewMode,
    state.hasKanbanView,
  ]);

  const mappedItemsForKanban = useMemo((): MapGridItem[] => {
    const items: MapGridItem[] = state.items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      scope: item.scope,
      style_url: item.style_url,
      imageUrl: item.map_image,
      layers: item.layers,
      plots: item.plots,
      municipalities: item.municipalities,
    }));
    return items;
  }, [state.items]);

  const pageActions = useCallback((): CrudViewProps<MPModel, MapsFormData>['pageActions'] => {
    const result: CrudViewProps<MPModel, MapsFormData>['pageActions'] = [];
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
          handleNewMaps,
          isVisibleAndDisabled,
        ),
        startIcon: <AddIcon />,
      });
    }
    return result;
  }, [t, handleNewMaps, state.status]);

  let pageTitle = t(`${domainKey}.home`);
  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if ((state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) && !isReadOnly) {
    pageTitle = t(`${domainKey}.edit`);
  } else if ((state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) && isReadOnly) {
    pageTitle = t(`${domainKey}.view`);
  }

  const crudViewProps: CrudViewProps<MPModel, MapsFormData> = {
    components: {
      Filters: MapsFilter,
      List: DataList,
      FormComponent: MapsFormAdapter,
      kanbanViewComponent: MapGrid as React.ComponentType<ListProps<MPModel>>,
    },
    showFormTitle: false,
    uiFlags,
    pageTitle,
    pageActions: pageActions(),
    activeSnackbars,
    listHookError: listHookError as { code?: string; message?: string } | null,
    items:
      state.viewMode === 'kanban' ? (mappedItemsForKanban as unknown as MPModel[]) : state.items,
    currentRecord: state.current as MPModel | null,
    currentFilters,
    isMutating: state.isMutating,
    dependencies: state.dependencies,
    activeView: state.viewMode,
    pagination,
    currentPageSize,
    handlers: {
      onFiltersChange: handleFiltersChange,
      onNew: handleNewMaps,
      onSave: handleSaveMaps,
      onFormChange: handleFormChange,
      onClosePanel: handleCloseMutationPanel,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange,
      onToggleView: () => {
        dispatch({ type: CAT.TOGGLE_VIEW });
      },
      listActions: {
        onEdit: handleEditMaps,
        onRemove: (record: MPModel): void => {
          handleRemoveMaps(record);
        },
        onReports: handleReportsMap,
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
      pagination={crudViewProps.pagination}
      currentPageSize={crudViewProps.currentPageSize}
      handlers={crudViewProps.handlers}
      text={crudViewProps.text}
      t={crudViewProps.t}
      showFormTitle={false}
    />
  );
};

export default Maps;
