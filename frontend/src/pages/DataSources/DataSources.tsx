/* eslint-disable implicit-arrow-linebreak */
/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/indent */
import {
  useCallback,
  useEffect,
  useState,
  useReducer,
  ReactElement,
  useRef,
  useContext,
  useMemo, // Import useMemo
} from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Typography, Alert } from '@mui/material';
import {
  getCrumbCfg,
  getListAct,
  getMutCmd,
  getMutOut,
  shouldReload,
  getNotifications,
  getErrSnack,
} from '../../hooks/crud.utils';
// Asegúrate de que la ruta de importación sea correcta para tu proyecto
import { getShowUI } from '../../hooks/getShowUI';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { BREADCRUMBS } from '../../config/routes.const';
import PageHeader from '../../components/Pages/PageHeader';
import type { ActionButtonProps } from '../../components/Pages/PageHeader';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import PVConfirmDelete from '../../components/Forms/PVConfirmDelete';
import { DataSourceModel as DSModel } from '../../models/datasources.model';
import DataSourceFilters from './DataSourceFilters';
import DataList from './DataList';
import EmptyState from '../../components/Pages/NoRecords';
import DataSourceMutations from './DataSourceMutations';
import { DataSourceFormData as DSFormData } from './DataSourceForm';
import {
  crudReducer,
  getInitialState,
  CRUD_STATE as CS,
  CRUD_ACTION_TYPE as CAT,
  CrudAction,
  CrudState,
} from '../../hooks/crudReducer';
import PVSnackbar, { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import { IFilter } from '../../config/interfaces';
import { ApiServiceContext } from '../../context/ApiServiceContext';

type DSState = CrudState<DSModel, DSFormData>;
type DSAction = CrudAction<DSModel, DSFormData>;

const DOMAIN = 'dataSources';

const DataSources = function DataSourcesComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();

  const apiService = useContext(ApiServiceContext);
  if (!apiService) {
    return <p>Error: API service not available.</p>;
  }

  const localReducer: React.Reducer<DSState, DSAction> = crudReducer;
  const initialState: DSState = getInitialState<DSModel, DSFormData>(CS.LOADING);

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
  } = useMutate<DSFormData, DSModel>(apiService, DOMAIN);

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
        t(`domains.${DOMAIN.toLowerCase()}.create_success`),
        t(`domains.${DOMAIN.toLowerCase()}.edit_success`),
        t(`domains.${DOMAIN.toLowerCase()}.delete_success`),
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
        mutateErrorMsg: t(`domains.${DOMAIN.toLowerCase()}.mutate_error`),
        deleteErrorMsg: t(`domains.${DOMAIN.toLowerCase()}.delete_error`),
        loadErrorMsg: t(`domains.${DOMAIN.toLowerCase()}.load_error`),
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
    setBreadcrumbs(
      getCrumbCfg(
        state.status,
        BREADCRUMBS.DATASOURCES,
        `domains.${DOMAIN.toLowerCase()}.create`,
        `domains.${DOMAIN.toLowerCase()}.edit`,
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

  const handleNewDataSource = useCallback((): void => {
    const action: DSAction = { type: CAT.NEW_FORM_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleEditDataSource = useCallback(
    (record: DSModel): void => {
      const action: DSAction = { type: CAT.EDIT_FORM_REQ, payload: record };
      dispatch(action);
    },
    [dispatch],
  );

  const handleSaveDataSource = useCallback(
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

  const handleRemoveDataSource = useCallback(
    (record: DSModel): void => {
      const action: DSAction = { type: CAT.DELETE_CONFIRM_REQ, payload: { id: record.id } };
      dispatch(action);
    },
    [dispatch],
  );

  const handleConfirmRemove = useCallback(async (): Promise<void> => {
    const action: DSAction = { type: CAT.DELETE_REQ };
    dispatch(action);
  }, [dispatch]);

  const handleCancelRemove = useCallback((): void => {
    const action: DSAction = { type: CAT.DELETE_CONFIRM_CANCEL };
    dispatch(action);
  }, [dispatch]);

  // ** NUEVO: Cálculo centralizado de las banderas de UI **
  const uiFlags = useMemo(
    () =>
      getShowUI({
      opStatus: state.status,
      userWantsFilters: showFilters,
      hasLoadError: !!listHookError,
      itemCount: state.items.length,
      // En este componente, los componentes de filtro/formulario no son opcionales
      hasFilterComponent: true,
      hasFormComponent: true,
    }),
    [state.status, showFilters, listHookError, state.items.length],
  );

  const pageActions = useCallback((): ActionButtonProps[] => {
    const result: ActionButtonProps[] = [];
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
        label: t(`domains.${DOMAIN.toLowerCase()}.create`),
        onClick: handleNewDataSource,
        variant: 'contained',
        color: 'primary',
        disabled: isVisibleAndDisabled,
        sx: { opacity: isVisibleAndDisabled ? 0.5 : 1 },
      });
    }
    return result;
  }, [t, handleNewDataSource, state.status]);

  let pageTitle = t(BREADCRUMBS.DATASOURCES.label);
  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`domains.${DOMAIN.toLowerCase()}.create`);
  } else if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
    pageTitle = t(`domains.${DOMAIN.toLowerCase()}.edit`);
  }

  return (
    <Box data-testid="datasources-container">
      <article className="main-page-article" data-testid="main-page-article">
        <PageHeader
          title={pageTitle}
          // ** REFACTORIZADO: El botón de filtros solo aparece si la lista se está mostrando **
          onToggleFilters={uiFlags.showList ? handleToggleFilters : undefined}
          actions={pageActions()}
          data-testid="datasources-page-header"
        />
        {activeSnackbars.map((snackbar) => (
          <PVSnackbar key={snackbar.id} severity={snackbar.severity} message={snackbar.message} />
        ))}

        {/* ** REFACTORIZADO: Renderizado condicional simplificado usando uiFlags ** */}

        {uiFlags.showFilters && (
          <DataSourceFilters
            onFiltersChange={handleFiltersChange}
            currentFilters={currentFilters}
          />
        )}

        {uiFlags.showLoadError && listHookError && (
          <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', mt: 2 }}>
            <Alert severity="error" sx={{ borderRadius: '8px' }}>
              <Typography variant="body1">
                Error: {listHookError?.code} - {listHookError?.message}
              </Typography>
            </Alert>
          </Box>
        )}

        {uiFlags.showEmpty && (
          <EmptyState
            title={t(`domains.${DOMAIN.toLowerCase()}.no_data`)}
            description={t(`domains.${DOMAIN.toLowerCase()}.click_new`)}
            actionText={t(`domains.${DOMAIN.toLowerCase()}.create`)}
            onActionClick={handleNewDataSource}
            minHeight="50vh"
          />
        )}

        {uiFlags.showList && (
          <DataList
            data={state.items}
            onEdit={handleEditDataSource}
            onRemove={handleRemoveDataSource}
            data-testid="datasources-data-list"
          />
        )}

        {uiFlags.showForm && (
          <DataSourceMutations
            recordToManage={state.current}
            onFormSubmit={handleSaveDataSource}
            onClosePanel={handleCloseMutationPanel}
            onFormChange={handleFormChange}
            isParentLoading={state.isMutating}
            isFormOpen={uiFlags.showForm}
          />
        )}

        {uiFlags.showDeleteConfirm && (
          <PVConfirmDelete
            open
            title={t('delete.title')}
            content={t('delete.body')}
            onCancel={handleCancelRemove}
            onConfirm={handleConfirmRemove}
            data-testid="datasources-delete-dialog"
          />
        )}
      </article>
    </Box>
  );
};

export default DataSources;
