import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@mui/material';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { BREADCRUMBS } from '../../config/routes.const';
import PageHeader from '../../components/Pages/PageHeader';
import type { ActionButtonProps } from '../../components/Pages/PageHeader';
import useList from '../../hooks/useList';
import useMutate from '../../hooks/useMutate';
import PVConfirmDelete from '../../components/Forms/PVConfirmDelete';
// import { GetAllParams } from '../../services/api/IApiService';
import { FetchApiService } from '../../services/api';
import { DataSourceModel } from '../../models/datasources.model';
import Filters, { FilterFields } from './Filters';
import DataList from './DataList';
import EmptyState from '../../components/Pages/NoRecords';
import Mutations from './Mutations';
import { DataSourceFormData } from './DataSourceForm';
import LS from '../../config/localstates.const';
import PVSnackbar from '../../components/PVSnackbar/PVSnackbar';
import ErrorPage from '../ErrorPage/ErrorPage';

type LocalStateType = (typeof LS)[keyof typeof LS];
const apiService = new FetchApiService('https://pv-int.ldttoolbox.app/api'); // @todo: Get from context
const DOMAIN = 'dataSources';

interface DataSourcesProps {
  defaultState?: LocalStateType;
}

const DataSources = function dataSourcesComponent({ defaultState }: DataSourcesProps) {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const [localState, setLocalState] = useState<LocalStateType>(defaultState || LS.REQUEST_LOAD);
  const [currentFilters, setCurrentFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [records, setRecords] = useState<DataSourceModel[]>([]);
  // const [params] = useState<GetAllParams>({ limit: 10 }); // @todo: Set filters, pagination, etc
  const [currentRecord, setCurrentRecord] = useState<DataSourceModel | undefined>(undefined);
  const [isMutating, setIsMutating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentFormData, setCurrentFormData] = useState<DataSourceFormData | undefined>(undefined);
  const [snackbarInfo, setSnackbarInfo] = useState<{
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
    key: number;
  } | null>(null);

  const {
    data: listData,
    error: listError,
    setTrigger,
    loading: listLoading,
  } = useList<DataSourceModel>(apiService, DOMAIN);

  const {
    create,
    update,
    remove,
    loading: mutateLoading,
    error: mutateHookError,
  } = useMutate<DataSourceFormData, DataSourceModel>(apiService, DOMAIN);

  useEffect(() => {
    if (localState === LS.REQUEST_LOAD) {
      setTrigger(Date.now());
    }
  }, [localState, setTrigger]);

  useEffect(() => {
    if (listData && !listError && !listLoading) {
      setRecords(listData);
      if (listData.length === 0) {
        setLocalState(LS.EMPTY_VIEW);
      } else {
        setLocalState(LS.LIST_VIEW);
      }
    }
  }, [listData, listError, listLoading]);

  useEffect(() => {
    const isSaving = localState === LS.SAVING_CREATE || localState === LS.SAVING_EDIT;
    const isRemoving = localState === LS.DELETING;

    if (isMutating && isSaving && !mutateLoading) {
      if (mutateHookError) {
        setSnackbarInfo({
          message: t('domains.datasources.mutate_error'),
          severity: 'error',
          key: Date.now(),
        });
        setIsMutating(false);
        setLocalState(LS.REQUEST_LOAD);
      } else {
        setSnackbarInfo({
          message: t(
            currentRecord && currentRecord.id
              ? 'domains.datasources.edit_success'
              : 'domains.datasources.create_success',
          ),
          severity: 'success',
          key: Date.now(),
        });
        setIsMutating(false);
        setCurrentRecord(undefined);
        setLocalState(LS.REQUEST_LOAD);
      }
    } else if (isDeleting && isRemoving && !mutateLoading) {
      if (mutateHookError) {
        setSnackbarInfo({
          message: t('domains.datasources.delete_error'),
          severity: 'error',
          key: Date.now(),
        });
        setIsDeleting(false);
        setLocalState(LS.REQUEST_LOAD);
      } else {
        setSnackbarInfo({
          message: t('domains.datasources.delete_success'),
          severity: 'success',
          key: Date.now(),
        });
        setIsDeleting(false);
        setCurrentRecord(undefined);
        setLocalState(LS.REQUEST_LOAD);
      }
    }
  }, [isMutating, isDeleting, localState, mutateLoading, mutateHookError]);

  useEffect(() => {
    const saveDataSource = async () => {
      if (currentFormData) {
        setIsMutating(true);
        if (currentRecord && currentRecord.id) {
          await update(currentRecord.id, currentFormData);
        } else {
          await create(currentFormData);
        }
      }
    };

    const isSaving = localState === LS.SAVING_CREATE || localState === LS.SAVING_EDIT;
    if (isSaving && !isMutating) {
      saveDataSource();
    }
  }, [localState, currentRecord, currentFormData, create, update, remove, isMutating, isDeleting]);

  useEffect(() => {
    if (listError) {
      setSnackbarInfo({
        message: t('domains.datasources.load_error'),
        severity: 'error',
        key: Date.now(),
      });
      setLocalState(LS.LOAD_ERROR);
    }
  }, [listError]);

  const handleFiltersChange = (filters: FilterFields) => {
    // console.log('handleFiltersChange', filters);
    setCurrentFilters(filters);
  };

  const handleFormChange = useCallback((formData: DataSourceFormData) => {
    setCurrentFormData(formData);
  }, []);

  useEffect(() => {
    // console.log('datasources.currentFilters', currentFilters);
  }, [currentFilters]);

  useEffect(() => {
    // console.log('datasources.currentFormData', currentFormData);
  }, [currentFormData]);

  useEffect(() => {
    if (localState === LS.FORM_CREATE) {
      setBreadcrumbs([
        BREADCRUMBS.DATASOURCES,
        { label: 'domains.datasources.create', path: BREADCRUMBS.DATASOURCES.path },
      ]);
    } else if (localState === LS.FORM_EDIT) {
      setBreadcrumbs([
        BREADCRUMBS.DATASOURCES,
        { label: 'domains.datasources.edit', path: BREADCRUMBS.DATASOURCES.path },
      ]);
    } else {
      setBreadcrumbs([BREADCRUMBS.DATASOURCES]);
    }
  }, [localState, setBreadcrumbs]);

  const handleToggleFilters = () => {
    setShowFilters((prev) => !prev);
  };

  const handleNewDataSource = useCallback(() => {
    setCurrentRecord(undefined);
    setLocalState(LS.FORM_CREATE);
  }, []);

  const handleEditDataSource = useCallback((record: DataSourceModel) => {
    setCurrentRecord(record);
    setLocalState(LS.FORM_EDIT);
  }, []);

  const handleSaveDataSource = useCallback(
    async (formData: DataSourceFormData): Promise<void> => {
      setCurrentFormData(formData);
      if (currentRecord && currentRecord.id) {
        setLocalState(LS.SAVING_EDIT);
      } else {
        setLocalState(LS.SAVING_CREATE);
      }
    },
    [currentRecord, setCurrentFormData],
  );

  const handleCloseMutationPanel = useCallback(() => {
    setIsMutating(false);
    setCurrentRecord(undefined);
    setLocalState(LS.REQUEST_LOAD);
  }, []);

  const handleRemoveDataSource = useCallback((record: DataSourceModel) => {
    setCurrentRecord(record);
    setLocalState(LS.CONFIRM_DELETE);
  }, []);

  const handleConfirmRemove = useCallback(async () => {
    if (currentRecord && currentRecord.id) {
      setIsDeleting(true);
      setLocalState(LS.DELETING);
      await remove(currentRecord.id);
    }
  }, [currentRecord, remove]);

  const handleCancelRemove = useCallback(() => {
    setCurrentRecord(undefined);
    setLocalState(LS.LIST_VIEW);
  }, []);

  const pageActions = useCallback(
    (currentLocalState: LocalStateType): ActionButtonProps[] => {
      const result: ActionButtonProps[] = [];
      if (currentLocalState === LS.EMPTY_VIEW || currentLocalState === LS.LIST_VIEW) {
        result.push({
          label: t('domains.datasources.create'),
          onClick: handleNewDataSource,
          variant: 'contained',
          color: 'primary',
        });
      }
      return result;
    },
    [t, handleNewDataSource],
  );

  const showMutations = localState === LS.FORM_CREATE || localState === LS.FORM_EDIT;

  let pageTitle = BREADCRUMBS.DATASOURCES.label;
  if (localState === LS.FORM_CREATE) {
    pageTitle = 'domains.datasources.create';
  } else if (localState === LS.FORM_EDIT) {
    pageTitle = 'domains.datasources.edit';
  }

  return (
    <Box data-testid="datasources-container">
      {/* <p>
        WIP:{' '}
        {JSON.stringify({ localState, mutateLoading, mutateError: mutateHookError, isMutating })}
      </p> */}
      <article className="main-page-article" data-testid="main-page-article">
        <PageHeader
          title={t(pageTitle)}
          onToggleFilters={localState === LS.LIST_VIEW ? handleToggleFilters : undefined}
          actions={pageActions(localState)}
          data-testid="datasources-page-header"
        />
        {localState === LS.LIST_VIEW && showFilters && (
          <Filters onFiltersChange={handleFiltersChange} />
        )}
        {localState === LS.LIST_VIEW && (
          <DataList
            data={records}
            onEdit={handleEditDataSource}
            onRemove={handleRemoveDataSource}
            data-testid="datasources-data-list"
          />
        )}
        {localState === LS.EMPTY_VIEW && (
          <EmptyState
            title={t('domains.datasources.no_data')}
            description={t('domains.datasources.click_new')}
            actionText={t('domains.datasources.create')}
            onActionClick={() => setLocalState(LS.FORM_CREATE)}
            minHeight="50vh"
          />
        )}
        {localState === LS.LOAD_ERROR && <ErrorPage code={Number(listError?.code) || 500} />}
        {showMutations && (
          <Mutations
            recordToManage={currentRecord}
            onFormSubmit={handleSaveDataSource}
            onClosePanel={handleCloseMutationPanel}
            onFormChange={handleFormChange}
            // isParentLoading={isMutationLoading}
          />
        )}
        {localState === LS.CONFIRM_DELETE && (
          <PVConfirmDelete
            open
            title={t('delete.title')}
            content={t('delete.body')}
            onCancel={handleCancelRemove}
            onConfirm={handleConfirmRemove}
            data-testid="datasources-delete-dialog"
          />
        )}
        {snackbarInfo && (
          <PVSnackbar
            key={snackbarInfo.key}
            severity={snackbarInfo.severity}
            message={snackbarInfo.message}
          />
        )}
      </article>
    </Box>
  );
};

DataSources.defaultProps = {
  defaultState: LS.REQUEST_LOAD,
};

export default DataSources;
