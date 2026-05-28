// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { Alert, Box } from '@mui/material';
import { Dayjs } from 'dayjs';
import { ReactElement, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import EmptyState from '../../components/Pages/NoRecords';
import PageHeader from '../../components/Pages/PageHeader';
import PublishDialog from '../../components/Publish/PublishDialog';
import { IFilter } from '../../config/interfaces';
import { APP_ROUTES, BREADCRUMBS } from '../../config/routes.const';
import { useApiService } from '../../context/ApiServiceContext';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import useList from '../../hooks/useList';
import { usePublish } from '../../hooks/usePublish';
import { InstanceModel } from '../../models/instances.model';
import InstancesFilter from './InstancesFilter';
import InstancesList from './InstancesList';

const Instances = function InstancesComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const { mapId, reportId } = useParams<{ mapId?: string; reportId: string }>();

  const isFromAllReports = !mapId;

  const [showDatePanel, setShowDatePanel] = useState(false);
  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);
  const [fromDate, setFromDate] = useState<Dayjs | null>(null);
  const [toDate, setToDate] = useState<Dayjs | null>(null);
  const [publishingInstance, setPublishingInstance] = useState<InstanceModel | null>(null);

  const {
    isPublishing,
    publishError,
    isPublishModalOpen,
    categories,
    loadingCategories,
    handlePublishSubmit,
    openPublishModal,
    closePublishModal,
  } = usePublish({
    resourceType: 'instances',
    resourceId: publishingInstance?.id,
    apiService,
  });

  const instanceFilters = useMemo(() => {
    const baseFilters: IFilter[] = [
      { field: 'report_id', op: 'eq' as IFilter['op'], value: reportId ?? '' },
    ];

    const fromDateUTC = fromDate?.startOf('day').toISOString();
    const toDateUTC = toDate?.endOf('day').toISOString();

    if (fromDateUTC) {
      baseFilters.push({ field: 'created_at', op: 'gte' as IFilter['op'], value: fromDateUTC });
    }
    if (toDateUTC) {
      baseFilters.push({ field: 'created_at', op: 'lte' as IFilter['op'], value: toDateUTC });
    }

    return [...baseFilters, ...currentFilters];
  }, [currentFilters, reportId, fromDate, toDate]);

  const {
    data: instancesData,
    pagination,
    handlePageChange,
    handlePageSizeChange,
    currentPageSize,
    loading: instancesLoading,
    error: instancesError,
    setTrigger: setInstancesTrigger,
  } = useList<InstanceModel>(
    apiService,
    'instances',
    { filters: instanceFilters },
    { enableServerPagination: true, initialPage: 1, initialPageSize: 10 },
  );

  useEffect(() => {
    setInstancesTrigger(Date.now());
  }, [setInstancesTrigger, currentFilters, fromDate, toDate]);

  const reportName = useMemo(() => instancesData?.[0]?.report?.name ?? '', [instancesData]);
  const mapName = useMemo(() => instancesData?.[0]?.report?.map?.name ?? '', [instancesData]);

  useEffect(() => {
    if (!reportName) return;

    const breadcrumbs = isFromAllReports
      ? [
          {
            label: t(BREADCRUMBS.ALL_REPORTS.label),
            path: BREADCRUMBS.ALL_REPORTS.path,
          },
          {
            label: `${t('domains.reports.instances_of')} ${reportName}`,
          },
        ]
      : [
          {
            label: t(BREADCRUMBS.MAPS.label),
            path: BREADCRUMBS.MAPS.path,
          },
          {
            label: mapName,
            path: `${APP_ROUTES.MAPS_VISUALISATION}/${mapId}`,
          },
          {
            label: `${t('domains.reports.home')} ${mapName}`,
            path: APP_ROUTES.REPORTS.replace(':mapId', mapId ?? ''),
          },
          {
            label: `${t('domains.reports.instances_of')} ${reportName}`,
          },
        ];

    setBreadcrumbs(breadcrumbs);
  }, [setBreadcrumbs, t, mapName, reportName, mapId, isFromAllReports]);

  const handleToggleDatePanel = useCallback(() => {
    setShowDatePanel((prev) => !prev);
  }, []);

  const handleFiltersChange = useCallback((filters: IFilter[]) => {
    setCurrentFilters(filters);
  }, []);

  const handleDateRangeChange = useCallback(
    (from: Dayjs | null, to: Dayjs | null) => {
      setFromDate(from);
      setToDate(to);
      setInstancesTrigger(Date.now());
    },
    [setInstancesTrigger],
  );

  const handleCloseDateFilters = useCallback(() => {
    setShowDatePanel(false);
  }, []);

  const handlePublish = useCallback(
    (instance: InstanceModel) => {
      setPublishingInstance(instance);
      openPublishModal();
    },
    [openPublishModal],
  );

  const handleClosePublish = useCallback(() => {
    closePublishModal();
    setPublishingInstance(null);
  }, [closePublishModal]);

  const enrichedInstances = useMemo(() => {
    if (!instancesData) return [];

    return instancesData.map((instance) => ({
      ...instance,
      map_name: instance.report?.map?.name,
    }));
  }, [instancesData]);

  const pageTitle = `${t('domains.reports.instances_of')} ${reportName}`;

  if (instancesError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          {t('domains.reports.load_error')}:{' '}
          {instancesError instanceof Error
            ? instancesError.message
            : JSON.stringify(instancesError)}
        </Alert>
      </Box>
    );
  }

  return (
    <Box data-testid="instances-container">
      <article className="main-page-article" data-testid="main-page-article">
        <PageHeader
          title={pageTitle}
          actions={[]}
          data-testid="instances-page-header"
          sx={{
            position: 'sticky',
            top: 0,
            background: '#fff',
            zIndex: 10,
            padding: '24px 24px 16px 24px',
            margin: '0 -24px',
          }}
        />

        {((enrichedInstances.length > 0 || currentFilters.length > 0 || fromDate) ?? toDate) && (
          <InstancesFilter
            onFiltersChange={handleFiltersChange}
            currentFilters={currentFilters}
            showDateFilters={showDatePanel}
            onDateRangeChange={handleDateRangeChange}
            onCloseDateFilters={handleCloseDateFilters}
            onToggleDateFilters={handleToggleDatePanel}
          />
        )}

        {!instancesLoading && enrichedInstances.length === 0 && (
          <EmptyState
            icon={
              <ErrorOutlineOutlinedIcon
                sx={{
                  fontSize: '24px',
                  color: '#7F8589',
                }}
              />
            }
            title={t('domains.reports.no_instances')}
            description={t('domains.reports.click_run_report')}
            minHeight="50vh"
          />
        )}

        {!instancesLoading && enrichedInstances.length > 0 && (
          <InstancesList
            data={enrichedInstances}
            pagination={pagination}
            currentPageSize={currentPageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            onPublish={handlePublish}
          />
        )}
      </article>

      <PublishDialog
        resourceType="instances"
        isOpen={isPublishModalOpen}
        isPublishing={isPublishing}
        publishError={publishError}
        onSubmit={handlePublishSubmit}
        onClose={handleClosePublish}
        initialName={publishingInstance?.report?.name ?? ''}
        initialDescription={''}
        categories={categories}
        loadingCategories={loadingCategories}
      />
    </Box>
  );
};

export default Instances;
