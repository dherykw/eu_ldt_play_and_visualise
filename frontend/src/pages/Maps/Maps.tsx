// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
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
import type { CrudViewProps, ListProps, MutationsProps } from '../../crud/CrudView';
import CrudView from '../../crud/CrudView';
import { getShowUI } from '../../crud/getShowUI';
import SearchFilter from '../../crud/SearchFilter';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import { MapsModel as DSModel, MapLayer, MapPlot, MapsFormData } from '../../models/maps.model';
import DataList from './MapsList';
import MunMutations from './MapsMutations';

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

type DSState = CrudState<DSModel, MapsFormData>;
type DSAction = CrudAction<DSModel, MapsFormData>;

const DOMAIN = 'maps';
const domainKey = `domains.${DOMAIN}`;

const Maps = function MapsComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const { id } = useParams();
  const navigate = useNavigate();
  const { isReadOnly, setIsReadOnly } = useReadOnly();

  const localReducer: React.Reducer<DSState, DSAction> = crudReducer;
  const initialState: DSState = {
    ...getInitialState<DSModel, MapsFormData>(CS.LOADING),
    viewMode: 'kanban',
    hasKanbanView: true,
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
  const latestFormDataRef = useRef<MapsFormData | undefined>(undefined);

  const {
    data: listHookData,
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<DSModel>(apiService, DOMAIN, { filters: currentFilters });

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<MapsFormData, DSModel>(apiService, DOMAIN);

  useEffect(() => {
    if (state.status === CS.LOADING && state.isLoadingList) {
      setListTrigger(Date.now());
    }
  }, [state.status, state.isLoadingList, setListTrigger, currentFilters]);

  useEffect(() => {
    const act = getListAct<DSModel, MapsFormData>(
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
      const cmd = getMutCmd<DSModel, MapsFormData>(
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

  useEffect(() => {
    if (state.isMutating && !mutateHookLoading && prevMutateHookLoading.current === true) {
      const out = getMutOut<DSModel, MapsFormData>(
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
        ...newNotif.map((snack) => ({ ...snack, id: String(Date.now()) })),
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
    setBreadcrumbs(
      getCrumbCfg(
        state.status,
        BREADCRUMBS.MAPS,
        `${domainKey}.create`,
        `${domainKey}.edit`,
        isReadOnly ? `${domainKey}.view` : undefined,
      ),
    );
  }, [state.status, setBreadcrumbs, t, isReadOnly]);

  useEffect(() => {
    setListTrigger(Date.now());
  }, [currentFilters]);

  const handleFiltersChange = (filters: IFilter[]): void => {
    setCurrentFilters(filters);
  };

  const handleToggleFilters = (): void => {
    setShowFilters((prev) => !prev);
  };

  const handleNewMaps = useCallback((): void => {
    const action: DSAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditMaps = useCallback(
    (record: DSModel): void => {
      const action: DSAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handleReportsMap = useCallback(
    (record: DSModel): void => {
      navigate(`/maps_visualisation/${record.id}/reports`);
    },
    [navigate],
  );

  const handleSaveMaps = useCallback(
    (formData: MapsFormData): void => {
      latestFormDataRef.current = formData;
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
    [dispatch, state.current],
  );

  const handleFormChange = useCallback(
    (formData: MapsFormData): void => {
      const action: DSAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(action);
    },
    [dispatch],
  );

  const handleCloseMutationPanel = useCallback((): void => {
    const action: DSAction = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, [dispatch]);

  const handleRemoveMaps = useCallback(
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

  useEffect(() => {
    if (id && state.status === CS.LIST_VIEW && state.items.length > 0) {
      const record = state.items.find((item) => item.id === id);
      if (record) {
        setIsReadOnly(true);
        handleEditMaps(record);
      } else {
        navigate('/404');
      }
    } else if (!id) {
      setIsReadOnly(false);
    }
  }, [id, state.status, state.items, handleEditMaps, navigate, setIsReadOnly]);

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

  const pageActions = useCallback((): CrudViewProps<DSModel, MapsFormData>['pageActions'] => {
    const result: CrudViewProps<DSModel, MapsFormData>['pageActions'] = [];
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
        onClick: handleNewMaps,
        variant: 'contained',
        color: 'primary',
        disabled: isVisibleAndDisabled,
        sx: { opacity: isVisibleAndDisabled ? 0.5 : 1 },
      });
    }
    return result;
  }, [t, handleNewMaps, state.status]);

  let pageTitle = t(BREADCRUMBS.MAPS.label);
  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if ((state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) && !isReadOnly) {
    pageTitle = t(`${domainKey}.edit`);
  } else if ((state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) && isReadOnly) {
    pageTitle = t(`${domainKey}.view`);
  }

  const crudViewProps: CrudViewProps<DSModel, MapsFormData> = {
    components: {
      Filters: SearchFilter,
      List: DataList,
      Mutations: MunMutations as React.ComponentType<MutationsProps<DSModel, MapsFormData>>,
      kanbanViewComponent: MapGrid as React.ComponentType<ListProps<DSModel>>,
    },
    uiFlags,
    pageTitle,
    pageActions: pageActions(),
    activeSnackbars,
    listHookError: listHookError as { code?: string; message?: string } | null,
    items:
      state.viewMode === 'kanban' ? (mappedItemsForKanban as unknown as DSModel[]) : state.items,
    currentRecord: state.current as DSModel | null,
    currentFilters,
    isMutating: state.isMutating,
    activeView: state.viewMode,
    handlers: {
      onToggleFilters: handleToggleFilters,
      onFiltersChange: handleFiltersChange,
      onNew: handleNewMaps,
      onSave: handleSaveMaps,
      onFormChange: handleFormChange,
      onClosePanel: handleCloseMutationPanel,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      onToggleView: () => {
        dispatch({ type: CAT.TOGGLE_VIEW });
      },
      listActions: {
        onEdit: handleEditMaps,
        onRemove: handleRemoveMaps,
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
      items={crudViewProps.items}
      currentRecord={crudViewProps.currentRecord}
      currentFilters={crudViewProps.currentFilters}
      isMutating={crudViewProps.isMutating}
      activeView={crudViewProps.activeView}
      handlers={crudViewProps.handlers}
      text={crudViewProps.text}
      t={crudViewProps.t}
      // eslint-disable-next-line max-len, prettier/prettier
      showPageHeader={state.status === CS.FORM_EDIT || state.status === CS.FORM_NEW || state.status === CS.SAVING_NEW || state.status === CS.SAVING_EDIT}
    />
  );
};

export default Maps;
