// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { ReactElement, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BREADCRUMBS } from '../../config/routes.const';
import { useApiService } from '../../context/ApiServiceContext';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import type { CrudViewProps, ListProps } from '../../crud/CrudView';
import { getShowUI } from '../../crud/getShowUI';
import useList from '../../hooks/useList';
import { MapsModel as MapModel } from '../../models/maps.model';
import { ReportsFormData as DSFormData, ReportsModel as DSModel } from '../../models/reports.model';
import AllReportsList from './AllReportsList';
import ReportsViewContainer from './components/ReportsViewContainer';
import useAllReportsCrud from './hooks/useAllReportsCrud';
import { getReportsCrudViewHandlers } from './utils/reportsCrudView.utils';
import { getReportsBreadcrumbLabel, getReportsPageTitle } from './utils/reportsPage.utils';

const DOMAIN = 'reports';
const domainKey = `domains.${DOMAIN}`;

type CrudStateType = import('../../crud/crudReducer').CrudStateType;

const getAllReportsBreadcrumbs = (
  status: CrudStateType,
  reportName: string | undefined,
  t: (key: string) => string,
): Array<{ label: string; path?: string }> => {
  const baseBreadcrumbs = [
    { label: t(BREADCRUMBS.ALL_REPORTS.label), path: BREADCRUMBS.ALL_REPORTS.path },
  ];

  const lastCrumbLabel = getReportsBreadcrumbLabel(status, domainKey, reportName, t);
  if (lastCrumbLabel) {
    return [...baseBreadcrumbs, { label: lastCrumbLabel }];
  }

  return baseBreadcrumbs;
};

const AllReports = function AllReportsComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();

  const [mapNames, setMapNames] = useState<Record<string, string>>({});
  const crudData = useAllReportsCrud({
    domainKey,
  });
  const {
    state,
    currentFilters,
    activeSnackbars,
    listHookError,
    formattedLoadError,
    handlers,
    isExporting,
    pagination,
    currentPageSize,
  } = crudData;

  const {
    data: allMapsData,
    loading: allMapsLoading,
    setTrigger: setMapsTrigger,
  } = useList<MapModel>(apiService, 'maps');

  useEffect(() => {
    setMapsTrigger(Date.now());
  }, [setMapsTrigger]);

  useEffect(() => {
    if (!allMapsLoading && allMapsData && allMapsData.length > 0) {
      const mapNamesMap: Record<string, string> = {};
      for (const map of allMapsData) {
        mapNamesMap[map.id] = map.name;
      }
      setMapNames(mapNamesMap);
    }
  }, [allMapsData, allMapsLoading]);

  useEffect(() => {
    const breadcrumbs = getAllReportsBreadcrumbs(state.status, state.current?.name, t);
    setBreadcrumbs(breadcrumbs);
  }, [setBreadcrumbs, t, state.status, state.current?.name]);

  const pageActions = useCallback((): CrudViewProps<DSModel, DSFormData>['pageActions'] => {
    return [];
  }, []);

  const uiFlags = useMemo(() => {
    const params = {
      opStatus: state.status,
      userWantsFilters: state.items.length > 0 || currentFilters.length > 0,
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
    listHookError,
    state.items.length,
    currentFilters.length,
    state.viewMode,
    state.hasKanbanView,
  ]);

  const defaultTitle = t('domains.reports.all_reports');
  const pageTitle = getReportsPageTitle({
    status: state.status,
    domainKey,
    t,
    defaultTitle,
  });

  const DataListWithMapNames = useCallback(
    (props: ListProps<DSModel>) => {
      return (
        <AllReportsList
          data={props.data}
          actions={props.actions}
          checkboxSelection={props.checkboxSelection}
          mapNames={mapNames}
          pagination={props.pagination}
          currentPageSize={props.currentPageSize}
          onPageChange={props.onPageChange}
          onPageSizeChange={props.onPageSizeChange}
        />
      );
    },
    [mapNames],
  );

  return (
    <ReportsViewContainer
      state={state}
      pageTitle={pageTitle}
      domainKey={domainKey}
      uiFlags={uiFlags}
      pageActions={pageActions()}
      activeSnackbars={activeSnackbars}
      listHookError={listHookError as { code?: string; message?: string } | null}
      loadErrorMessage={formattedLoadError}
      currentFilters={currentFilters}
      handlers={{
        ...getReportsCrudViewHandlers(handlers),
        onSwitchToEdit: handlers.onSwitchToEdit,
        onRemove: handlers.onRemove,
        onConfirmRemove: handlers.onConfirmRemove,
        onExport: handlers.onExport,
        onPageChange: handlers.onPageChange,
        onPageSizeChange: handlers.onPageSizeChange,
      }}
      pagination={pagination}
      currentPageSize={currentPageSize}
      t={t}
      ListComponent={DataListWithMapNames}
      showMapFilter={true}
      isAllReports={true}
      isExporting={isExporting}
    />
  );
};

export default AllReports;
