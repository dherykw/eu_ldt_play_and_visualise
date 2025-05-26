import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@mui/material';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { Crumb } from '../../config/interfaces';
import { BREADCRUMBS } from '../../config/routes.const';
import PageHeader from '../../components/Pages/PageHeader';
import type { ActionButtonProps } from '../../components/Pages/PageHeader';
import useList from '../../hooks/useList';
// import { GetAllParams } from '../../services/api/IApiService';
import { FetchApiService } from '../../services/api';
import { DataSourceModel } from '../../models/datasources.model';
import Filters, { FilterFields } from './Filters';
import DataList from './DataList';
import EmptyState from '../../components/Pages/NoRecords';
import Mutations from './Mutations';
import { DataSourceFormData } from './DataSourceForm';

const apiService = new FetchApiService('http://localhost:3000/api'); // @todo: Get from context

const LOCAL_STATES = ['no_records', 'list', 'create'] as const;
type LocalStateType = (typeof LOCAL_STATES)[number];

interface DataSourcesProps {
  defaultState?: LocalStateType;
}

const DataSources = function dataSourcesComponent({ defaultState }: DataSourcesProps) {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const [currentFilters, setCurrentFilters] = useState({});
  const [localState, setLocalState] = useState<LocalStateType>(defaultState || 'no_records');
  const [showFilters, setShowFilters] = useState(false);
  const [dataSourceToEdit, setDataSourceToEdit] = useState<DataSourceModel | undefined>(undefined);
  // const [params] = useState<GetAllParams>({ limit: 10 }); // @todo: Set filters, pagination, etc
  const { data: dataSources } = useList<DataSourceModel>(apiService, 'datasources');

  const handleFiltersChange = (filters: FilterFields) => {
    setCurrentFilters(filters);
  };

  useEffect(() => {
    // console.log('datasources.currentFilters', currentFilters);
  }, [currentFilters]);

  useEffect(() => {
    const crumbs: Crumb[] = [BREADCRUMBS.DATASOURCES];
    setBreadcrumbs(crumbs);
  }, []);

  const handleToggleFilters = () => {
    setShowFilters((prev) => !prev);
  };

  const handleNewDataSource = () => {
    setDataSourceToEdit(undefined);
    setLocalState('create');
  };

  const handleSaveDataSource = useCallback(
    (formData: DataSourceFormData): void => {
      console.log('handleSaveDataSource.Form Data Received:', formData);
    },
    [
      /* dataSourceToEdit */
    ],
  );

  const pageActions: ActionButtonProps[] = [
    {
      label: t('domains.datasources.create'),
      onClick: handleNewDataSource,
      variant: 'contained',
      color: 'primary',
    },
  ];

  return (
    <Box data-testid="datasources-container">
      <article className="main-page-article" data-testid="main-page-article">
        <PageHeader
          title={t(BREADCRUMBS.DATASOURCES.label)}
          onToggleFilters={localState === 'list' ? handleToggleFilters : undefined}
          actions={pageActions}
          data-testid="datasources-page-header"
        />
        {localState === 'list' && showFilters && <Filters onFiltersChange={handleFiltersChange} />}
        {localState === 'list' && (
          <DataList data={dataSources} data-testid="datasources-data-list" />
        )}
        {localState === 'no_records' && (
          <EmptyState
            title={t('domains.datasources.no_data')}
            description={t('domains.datasources.click_new')}
            actionText={t('domains.datasources.create')}
            onActionClick={() => setLocalState('list')}
            minHeight="50vh"
          />
        )}
        {localState === 'create' && (
          <Mutations
            recordToManage={dataSourceToEdit}
            onFormSubmit={handleSaveDataSource}
            onClosePanel={() => setLocalState('no_records')} // @wip: no_records or list
            // isParentLoading={isMutationLoading}
          />
        )}
      </article>
    </Box>
  );
};

DataSources.defaultProps = {
  defaultState: 'loading',
};

export default DataSources;
