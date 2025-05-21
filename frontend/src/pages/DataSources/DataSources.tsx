import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@mui/material';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { Crumb } from '../../config/interfaces';
import { BREADCRUMBS } from '../../config/routes.const';
import PageHeader from '../../components/Pages/PageHeader';
import type { ActionButtonProps } from '../../components/Pages/PageHeader';
import PVDialog from '../../components/PVDialog/PVDialog';
import useList from '../../hooks/useList';
// import { GetAllParams } from '../../services/api/IApiService';
import { FetchApiService } from '../../services/api';
import { DataSource } from '../../models/datasources.model';
import Filters, { FilterFields } from './Filters';
import DataList from './DataList';

const apiService = new FetchApiService('http://localhost:3000/api'); // @todo: Get from context

const DataSources = function dataSourcesComponent() {
  const { t } = useTranslation();
  const [currentFilters, setCurrentFilters] = useState({});

  const handleFiltersChange = (filters: FilterFields) => {
    setCurrentFilters(filters);
  };

  useEffect(() => {
    // console.log('datasources.currentFilters', currentFilters);
  }, [currentFilters]);

  const { setBreadcrumbs } = useBreadcrumb();
  const [showFilters, setShowFilters] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  // const [params] = useState<GetAllParams>({ limit: 10 }); // @todo: Set filters, pagination, etc
  const { data: dataSources } = useList<DataSource>(apiService, 'datasources');

  useEffect(() => {
    const crumbs: Crumb[] = [BREADCRUMBS.DATASOURCES];
    setBreadcrumbs(crumbs);
  }, []);

  const handleToggleFilters = () => {
    setShowFilters((prev) => !prev);
  };

  const handleNewDataSource = () => {
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
  };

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
          onToggleFilters={handleToggleFilters}
          actions={pageActions}
          data-testid="datasources-page-header"
        />
        {showFilters && <Filters onFiltersChange={handleFiltersChange} />}
        <DataList data={dataSources} data-testid="datasources-data-list" />
        <PVDialog
          open={dialogOpen}
          title={t('domains.datasources.create')}
          content="WIP: We are actively working on the implementation at this time"
          buttons={[
            {
              text: 'Ok',
              onClick: handleCloseDialog,
              variant: 'contained',
              autoFocus: true,
            },
          ]}
        />
      </article>
    </Box>
  );
};

export default DataSources;
