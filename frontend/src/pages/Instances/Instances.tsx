// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useEffect, useState, useMemo, ReactElement, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Box, Alert } from '@mui/material';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { BREADCRUMBS, APP_ROUTES } from '../../config/routes.const';
import { useApiService } from '../../context/ApiServiceContext';
import useList from '../../hooks/useList';
import { InstanceModel } from '../../models/instances.model';
import { ReportsModel } from '../../models/reports.model';
import { MapsModel } from '../../models/maps.model';
import PageHeader from '../../components/Pages/PageHeader';
import EmptyState from '../../components/Pages/NoRecords';
import InstancesList from './InstancesList';
import SearchFilter from '../../crud/SearchFilter';
import { IFilter } from '../../config/interfaces';

const Instances = function InstancesComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const { mapId, reportId } = useParams<{ mapId: string; reportId: string }>();

  const [showFilters, setShowFilters] = useState(false);
  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);
  const [reportName, setReportName] = useState<string>('');
  const [mapName, setMapName] = useState<string>('');

  const instanceFilters = useMemo(() => {
    const baseFilters: IFilter[] = [
      { field: 'report_id', op: 'eq' as IFilter['op'], value: reportId ?? '' },
    ];
    return currentFilters.length > 0 ? [...baseFilters, ...currentFilters] : baseFilters;
  }, [currentFilters, reportId]);

  const {
    data: instancesData,
    loading: instancesLoading,
    error: instancesError,
    setTrigger: setInstancesTrigger,
  } = useList<InstanceModel>(apiService, 'instances', {
    filters: instanceFilters,
  });

  const {
    data: reportData,
    loading: reportLoading,
    setTrigger: setReportTrigger,
  } = useList<ReportsModel>(apiService, `maps/${mapId}/reports`);

  const {
    data: mapData,
    loading: mapLoading,
    setTrigger: setMapTrigger,
  } = useList<MapsModel>(apiService, 'maps');

  useEffect(() => {
    setInstancesTrigger(Date.now());
    setReportTrigger(Date.now());
    setMapTrigger(Date.now());
  }, [setInstancesTrigger, setReportTrigger, setMapTrigger, currentFilters]);

  useEffect(() => {
    if (!reportLoading && reportData && reportData.length > 0) {
      const currentReport = reportData.find((report) => report.id === reportId);
      if (currentReport) {
        setReportName(currentReport.name);
      }
    }
  }, [reportData, reportLoading, reportId]);

  useEffect(() => {
    if (!mapLoading && mapData && mapData.length > 0) {
      const currentMap = mapData.find((map) => map.id === mapId);
      if (currentMap) {
        setMapName(currentMap.name);
      }
    }
  }, [mapData, mapLoading, mapId]);

  useEffect(() => {
    if (mapName && reportName) {
      const breadcrumbs = [
        BREADCRUMBS.MAPS,
        {
          label: `${t('domains.reports.home')} ${mapName}`,
          path: APP_ROUTES.REPORTS.replace(':mapId', mapId || ''),
        },
        {
          label: `${t('domains.reports.instances_of')} ${reportName}`,
        },
      ];
      setBreadcrumbs(breadcrumbs);
    }
  }, [setBreadcrumbs, t, mapName, reportName, mapId]);

  const handleToggleFilters = useCallback(() => {
    setShowFilters((prev) => !prev);
  }, []);

  const handleFiltersChange = useCallback((filters: IFilter[]) => {
    setCurrentFilters(filters);
  }, []);

  const enrichedInstances = useMemo(() => {
    if (!instancesData) return [];

    return instancesData.map((instance) => ({
      ...instance,
      map_name: mapName,
    }));
  }, [instancesData, mapName]);

  const pageTitle = `${t('domains.reports.instances_of')} ${reportName}`;

  if (instancesError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          {t('domains.reports.load_error')}: {String(instancesError)}
        </Alert>
      </Box>
    );
  }

  return (
    <Box data-testid="instances-container">
      <article className="main-page-article" data-testid="main-page-article">
        <PageHeader
          title={pageTitle}
          onToggleFilters={handleToggleFilters}
          showFilterIcon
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

        {showFilters && (
          <SearchFilter onFiltersChange={handleFiltersChange} currentFilters={currentFilters} />
        )}

        {!instancesLoading && enrichedInstances.length === 0 && (
          <EmptyState
            title={t('domains.reports.no_instances')}
            description={t('domains.reports.click_run_report')}
          />
        )}

        {!instancesLoading && enrichedInstances.length > 0 && (
          <InstancesList data={enrichedInstances} checkboxSelection={false} />
        )}
      </article>
    </Box>
  );
};

export default Instances;
