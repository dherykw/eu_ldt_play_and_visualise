// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useEffect, useState, useReducer, ReactElement, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import {
  getListAct,
  getMutCmd,
  getMutOut,
  shouldReload,
  getNotifications,
  getErrSnack,
} from '../../crud/crud.utils';
import { getShowUI } from '../../crud/getShowUI';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { APP_ROUTES, BREADCRUMBS } from '../../config/routes.const';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import { ReportsModel as DSModel, ReportsFormData as DSFormData } from '../../models/reports.model';
import { MapsModel as MapModel } from '../../models/maps.model';
import SearchFilter from '../../crud/SearchFilter';
import DataList from './ReportsList';
import {
  crudReducer,
  getInitialState,
  CRUD_STATE as CS,
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  CrudState,
} from '../../crud/crudReducer';
import { IFilter } from '../../config/interfaces';
import { useApiService } from '../../context/ApiServiceContext';
import CrudView from '../../crud/CrudView';
import type { CrudViewProps, MutationsProps } from '../../crud/CrudView';
import type { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import ReportsMutations from './ReportsMutations';

type DSState = CrudState<DSModel, DSFormData>;
type DSAction = CrudAction<DSModel, DSFormData>;

const DOMAIN = 'reports';
const domainKey = `domains.${DOMAIN}`;

type CrudStateType = import('../../crud/crudReducer').CrudStateType;

const getReportsBreadcrumbs = (
  status: CrudStateType,
  mapName: string,
  mapId: string,
  t: (key: string) => string,
): Array<{ label: string; path?: string }> => {
  const baseBreadcrumbs = [
    BREADCRUMBS.MAPS,
    {
      label: `${t('domains.reports.home')} ${mapName}`,
      path: APP_ROUTES.REPORTS.replace(':mapId', mapId),
    },
  ];

  if (status === CS.FORM_NEW || status === CS.NEW_ERROR) {
    return [...baseBreadcrumbs, { label: t(`${domainKey}.create`) }];
  }
  if (status === CS.FORM_EDIT || status === CS.EDIT_ERROR) {
    return [...baseBreadcrumbs, { label: t(`${domainKey}.edit`) }];
  }

  return baseBreadcrumbs;
};

const Reports = function ReportsComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const { mapId } = useParams<{ mapId: string }>();

  const [mapName, setMapName] = useState<string>('');
  const [isLoadingMap, setIsLoadingMap] = useState<boolean>(true);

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
    data: allMapsData,
    error: allMapsError,
    loading: allMapsLoading,
    setTrigger: setMapsTrigger,
  } = useList<MapModel>(apiService, 'maps');

  useEffect(() => {
    setMapsTrigger(Date.now());
  }, [setMapsTrigger]);

  useEffect(() => {
    if (allMapsLoading) return;

    if ((allMapsError ?? !mapId) || !allMapsData || allMapsData.length === 0) {
      setMapName(t('common.unknown_map'));
      setIsLoadingMap(false);
      return;
    }

    const currentMap = allMapsData.find((map) => map.id === mapId);
    setMapName(currentMap ? currentMap.name : t('common.unknown_map'));
    setIsLoadingMap(false);
  }, [allMapsData, mapId, allMapsError, allMapsLoading, t]);

  const {
    data: listHookData,
    error: listHookError,
    setTrigger: setListTrigger,
    loading: listHookLoading,
  } = useList<DSModel>(apiService, 'reports', {
    filters: [
      ...currentFilters,
      { field: 'map_id', op: 'eq' as IFilter['op'], value: mapId ?? '' },
    ],
  });

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<DSFormData, DSModel>(apiService, `maps/${mapId}/reports`);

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
      if (!state.isMutating || !cmd) return;
      if (mutationTriggeredRef.current) return;
      mutationTriggeredRef.current = true;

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
        if (out.dispatchAct) dispatch(out.dispatchAct);
        if (out.snack) setSuccessNotification(out.snack);
        if (out.error) setOperationError(out.error);
      }
      mutationTriggeredRef.current = false;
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
        ...newNotif.map((snack) => ({ ...snack, id: crypto.randomUUID() })),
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
    if (mapId && !isLoadingMap) {
      const breadcrumbs = getReportsBreadcrumbs(state.status, mapName, mapId, t);
      setBreadcrumbs(breadcrumbs);
    }
  }, [mapId, mapName, setBreadcrumbs, t, state.status, isLoadingMap]);

  useEffect(() => {
    setListTrigger(Date.now());
  }, [currentFilters, setListTrigger]);

  const handleFiltersChange = (filters: IFilter[]): void => setCurrentFilters(filters);
  const handleToggleFilters = (): void => setShowFilters((prev) => !prev);

  const handleNewReports = useCallback((): void => {
    const action: DSAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditReports = useCallback(
    (record: DSModel): void => {
      const action: DSAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handleSaveReports = useCallback(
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

  const handleRemoveReports = useCallback(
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
        onClick: handleNewReports,
        variant: 'contained',
        color: 'primary',
        disabled: isVisibleAndDisabled,
        sx: { opacity: isVisibleAndDisabled ? 0.5 : 1 },
      });
    }
    return result;
  }, [t, handleNewReports, state.status]);

  let pageTitle = `${t('domains.reports.home')} ${mapName || t('common.unknown_map')}`;
  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
    pageTitle = t(`${domainKey}.edit`);
  }

  const crudViewProps: CrudViewProps<DSModel, DSFormData> = {
    components: {
      Filters: SearchFilter,
      List: DataList,
      Mutations: ReportsMutations as React.ComponentType<MutationsProps<DSModel, DSFormData>>,
    },
    uiFlags,
    pageTitle,
    pageActions: pageActions(),
    activeSnackbars,
    listHookError: listHookError as { code?: string; message?: string } | null,
    items: state.items,
    currentRecord: state.current ?? null,
    currentFilters,
    isMutating: state.isMutating,
    activeView: state.viewMode,
    handlers: {
      onToggleFilters: handleToggleFilters,
      onFiltersChange: handleFiltersChange,
      onNew: handleNewReports,
      onSave: handleSaveReports,
      onFormChange: handleFormChange,
      onClosePanel: handleCloseMutationPanel,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      listActions: {
        onEdit: handleEditReports,
        onRemove: handleRemoveReports,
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
    />
  );
};

export default Reports;
