import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Typography } from '@mui/material';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { Crumb } from '../../config/interfaces';
import { BREADCRUMBS } from '../../config/routes.const';
import PageHeader from '../../components/Pages/PageHeader';
import type { ActionButtonProps } from '../../components/Pages/PageHeader';
import PVDialog from '../../components/PVDialog/PVDialog';

const DataSources = function dataSources() {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const [showFilters, setShowFilters] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const crumbs: Crumb[] = [BREADCRUMBS.DATASOURCES];
    setBreadcrumbs(crumbs);
  }, [setBreadcrumbs]);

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
      label: t('dataSources.actions.newDataSourceButton', 'New Data Source'),
      onClick: handleNewDataSource,
      variant: 'contained',
      color: 'primary',
    },
  ];

  return (
    <Box>
      <article className="main-page-article" data-testid="main-page-article">
        <PageHeader
          title={t(BREADCRUMBS.DATASOURCES.label)}
          onToggleFilters={handleToggleFilters}
          actions={pageActions}
        />
        {showFilters && (
          <Box sx={{ p: 2, mb: 2 }}>
            <Typography component="h2" variant="h6">
              {t('dataSources.filters.title', 'Filters')}
            </Typography>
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
        <PVDialog
          open={dialogOpen}
          title={t('dataSources.dialog.title', 'New Data Source')}
          content={t(
            'dataSources.dialog.content',
            'WIP: We are actively working on the implementation at this time',
          )}
          buttons={[
            {
              text: t('dataSources.dialog.buttons.ok', 'Ok'),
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
