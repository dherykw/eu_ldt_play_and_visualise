import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Typography } from '@mui/material';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { Crumb } from '../../config/interfaces';
import { BREADCRUMBS } from '../../config/routes.const';
import PageHeader from '../../components/Pages/PageHeader';
import type { ActionButtonProps } from '../../components/Pages/PageHeader';

// const LogoutDialog = function logoutDialog({ open, handleClose }: Props) {

const DataSources = function dataSources() {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const crumbs: Crumb[] = [BREADCRUMBS.DATASOURCES];
    setBreadcrumbs(crumbs);
  }, [setBreadcrumbs]);

  const handleToggleFilters = () => {
    setShowFilters((prev) => !prev);
  };

  const handleNewDataSource = () => {
    // console.log('@wip: New Data Source button clicked');
  };

  const pageActions: ActionButtonProps[] = [
    {
      label: t('dataSources.actions.newDataSourceButton', 'New Data Source'),
      onClick: handleNewDataSource,
      variant: 'contained',
      color: 'primary',
    },
  ];

  return (
    <>
      <PageHeader
        title={t(BREADCRUMBS.DATASOURCES.label)}
        onToggleFilters={handleToggleFilters}
        actions={pageActions}
      />
      {showFilters && (
        <Box
          sx={{
            p: 2,
            mb: 2,
            border: '1px dashed grey',
            borderRadius: 1,
            backgroundColor: 'background.paper',
          }}
        >
          <Typography variant="h6">{t('dataSources.filters.title', 'Filters')}</Typography>
          <Typography>
            {t('dataSources.filters.placeholder', 'Search and filter controls will go here...')}
          </Typography>
        </Box>
      )}
      <Typography>
        {t(
          'dataSources.content.placeholder',
          'Main content of the Data Sources page (e.g., the table) will go here...',
        )}
      </Typography>
    </>
  );
};

export default DataSources;
