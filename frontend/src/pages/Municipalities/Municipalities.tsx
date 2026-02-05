// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AddIcon from '@mui/icons-material/Add';
import { ReactElement, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getCrumbCfg,
  getListAct,
  getMutCmd,
  getMutOut,
  shouldReload,
  getNotifications,
  getErrSnack,
  createPageActionButton,
  buildErrorMessage,
} from '../../crud/crud.utils';
import { getDeleteConfirmationContent } from '../../crud/crudDelete.utils';
import { getShowUI } from '../../crud/getShowUI';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { BREADCRUMBS } from '../../config/routes.const';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import { MunicipalitiesModel as MUModel } from '../../models/municipalities.model';
import { IMunicipalityDependency } from '../../types/dependencies.types';
import DataList from './MunicipalitiesList';
import {
  MunicipalitiesFormAdapter,
  MunicipalitiesFormData as MUFormData,
} from './MunicipalitiesForm';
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
import type { CrudViewProps } from '../../crud/CrudView';
import type { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import MunicipalitiesFilter from './MunicipalitiesFilter';

type MUState = CrudState<MUModel, MUFormData>;
type MUAction = CrudAction<MUModel, MUFormData>;

const DOMAIN = 'municipalities';
const domainKey = `domains.${DOMAIN}`;

const Municipalities = function MunicipalitiesComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();

  const localReducer: React.Reducer<MUState, MUAction> = crudReducer;
  const initialState: MUState = {
    ...getInitialState<MUModel, MUFormData>(CS.LOADING),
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
  } = useList<MUModel>(apiService, DOMAIN, { filters: currentFilters });

  const {
    create,
    update,
    remove,
    loading: mutateHookLoading,
    error: mutateHookError,
  } = useMutate<MUFormData, MUModel>(apiService, DOMAIN);

  useEffect(() => {
    if (state.status === CS.LOADING && state.isLoadingList) {
      setListTrigger(Date.now());
    }
  }, [state.status, state.isLoadingList, setListTrigger, currentFilters]);

  useEffect(() => {
    const act = getListAct<MUModel, MUFormData>(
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
      const cmd = getMutCmd<MUModel, MUFormData>(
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
        await create(cmd.args[0] as MUFormData);
      } else if (cmd.type === 'edit') {
        await update(cmd.args[0] as string, cmd.args[1] as MUFormData);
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
      const out = getMutOut<MUModel, MUFormData>(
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
      const action: MUAction = { type: CAT.LOAD_REQ };
      dispatch(action);
    }
  }, [state.status, dispatch]);

  useEffect(() => {
    setBreadcrumbs(
      getCrumbCfg(
        state.status,
        {
          label: t(BREADCRUMBS.MUNICIPALITIES.label),
          path: BREADCRUMBS.MUNICIPALITIES.path,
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

  const handleNewMunicipalities = useCallback((): void => {
    const action: MUAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditMunicipalities = useCallback(
    (record: MUModel): void => {
      const action: MUAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handleSaveMunicipalities = useCallback(
    (formData: MUFormData): void => {
      const formUpdateAction: MUAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(formUpdateAction);
      if (state.current?.id) {
        const saveEditAction: MUAction = { type: CAT.SAVE_EDIT_REQ };
        dispatch(saveEditAction);
      } else {
        const saveNewAction: MUAction = { type: CAT.SAVE_NEW_REQ };
        dispatch(saveNewAction);
      }
    },
    [dispatch, state.current],
  );

  const handleFormChange = useCallback(
    (formData: MUFormData): void => {
      const action: MUAction = { type: CAT.FORM_UPDATE, payload: formData };
      dispatch(action);
    },
    [dispatch],
  );

  const handleCloseMutationPanel = useCallback((): void => {
    const action: MUAction = { type: CAT.FORM_CLOSE, reload: false };
    dispatch(action);
  }, [dispatch]);

  const handleRemoveMunicipalities = useCallback(
    async (record: MUModel): Promise<void> => {
      try {
        const result = await apiService.request<{
          hasDependencies: boolean;
          dependencies: IMunicipalityDependency | null;
        }>(`municipalities/${record.id}/check-dependencies`, 'GET');

        const action: MUAction = {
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
    const action: MUAction = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleCancelRemove = useCallback((): void => {
    const action: MUAction = { type: CAT.DELETE_CONFIRM_CANCEL };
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

  const pageActions = useCallback((): CrudViewProps<MUModel, MUFormData>['pageActions'] => {
    const result: CrudViewProps<MUModel, MUFormData>['pageActions'] = [];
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
          handleNewMunicipalities,
          isVisibleAndDisabled,
        ),
        startIcon: <AddIcon />,
      });
    }
    return result;
  }, [t, handleNewMunicipalities, state.status]);

  let pageTitle = t(BREADCRUMBS.MUNICIPALITIES.label);
  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
    pageTitle = t(`${domainKey}.edit`);
  }

  const crudViewProps: CrudViewProps<MUModel, MUFormData> = {
    components: {
      Filters: MunicipalitiesFilter,
      List: DataList,
      FormComponent: MunicipalitiesFormAdapter,
    },
    uiFlags,
    pageTitle,
    pageActions: pageActions(),
    activeSnackbars,
    listHookError: listHookError as { code?: string; message?: string } | null,
    items: state.items,
    currentRecord: state.current as MUModel | null,
    currentFilters,
    isMutating: state.isMutating,
    dependencies: state.dependencies,
    activeView: state.viewMode,
    handlers: {
      onToggleFilters: handleToggleFilters,
      onFiltersChange: handleFiltersChange,
      onNew: handleNewMunicipalities,
      onSave: handleSaveMunicipalities,
      onFormChange: handleFormChange,
      onClosePanel: handleCloseMutationPanel,
      onConfirmRemove: handleConfirmRemove,
      onCancelRemove: handleCancelRemove,
      listActions: {
        onEdit: handleEditMunicipalities,
        onRemove: (record: MUModel): void => {
          handleRemoveMunicipalities(record);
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

export default Municipalities;
