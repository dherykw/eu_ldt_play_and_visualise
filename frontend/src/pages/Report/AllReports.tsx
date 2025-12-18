// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useEffect, useState, useMemo, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@mui/material';
import { getShowUI } from '../../crud/getShowUI';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { BREADCRUMBS } from '../../config/routes.const';
import useList from '../../hooks/useList';
import useAllReportsCrud from './hooks/useAllReportsCrud';
import { ReportsModel as DSModel, ReportsFormData as DSFormData } from '../../models/reports.model';
import { MapsModel as MapModel } from '../../models/maps.model';
import SearchFilter from '../../crud/SearchFilter';
import AllReportsList from './AllReportsList';
import { CRUD_STATE as CS } from '../../crud/crudReducer';
import { useApiService } from '../../context/ApiServiceContext';
import CrudView from '../../crud/CrudView';
import type { CrudViewProps, ListActions } from '../../crud/CrudView';
import { ReportsFormAdapter } from './ReportsForm/ReportsForm';
import { getReportsPageTitle, getReportsBreadcrumbLabel } from './utils/reportsPage.utils';
import ReportsPageHeader from './components/ReportsPageHeader';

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
  const { state, currentFilters, showFilters, activeSnackbars, listHookError, handlers } = crudData;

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

  const defaultTitle = t('domains.reports.all_reports');
  const pageTitle = getReportsPageTitle({
    status: state.status,
    domainKey,
    t,
    defaultTitle,
  });

  const DataListWithMapNames = useCallback(
    (props: {
      readonly data: DSModel[];
      readonly actions: ListActions<DSModel>;
      readonly checkboxSelection: boolean;
    }) => {
      return (
        <AllReportsList
          data={props.data}
          actions={props.actions}
          checkboxSelection={props.checkboxSelection}
          mapNames={mapNames}
        />
      );
    },
    [mapNames],
  );

  return (
    <Box>
      {state.status === CS.FORM_VIEW && state.current && (
        <ReportsPageHeader
          title={pageTitle}
          actions={{
            onEdit: handlers.onSwitchToEdit,
            onDelete: () => handlers.onRemove(state.current!),
            onExport: () => void handlers.onExport(state.current!.id),
          }}
          t={t}
          isExporting={state.isMutating}
        />
      )}
      <CrudView
        components={{
          Filters: SearchFilter,
          List: DataListWithMapNames,
          FormComponent: ReportsFormAdapter,
        }}
        uiFlags={uiFlags}
        pageTitle={state.status === CS.FORM_VIEW ? '' : pageTitle}
        pageActions={pageActions()}
        activeSnackbars={activeSnackbars}
        listHookError={listHookError as { code?: string; message?: string } | null}
        items={state.items}
        currentRecord={state.current ?? null}
        currentFilters={currentFilters}
        isMutating={state.isMutating}
        activeView={state.viewMode}
        showFormTitle={state.status !== CS.FORM_VIEW}
        handlers={{
          onToggleFilters: handlers.onToggleFilters,
          onFiltersChange: handlers.onFiltersChange,
          onNew: handlers.onNew,
          onSave: handlers.onSave,
          onFormChange: handlers.onFormChange,
          onClosePanel: handlers.onClosePanel,
          onConfirmRemove: handlers.onConfirmRemove,
          onCancelRemove: handlers.onCancelRemove,
          listActions: {
            onEdit: handlers.onEdit,
            onRemove: handlers.onRemove,
            onDetails: handlers.onDetails,
            onInstanceHistory: handlers.onInstanceHistory,
          },
        }}
        text={{
          domain: DOMAIN,
          deleteTitle: t(`${domainKey}.delete_title`),
          deleteBody: t(`${domainKey}.delete_body`),
        }}
        t={t}
      />
    </Box>
  );
};

export default AllReports;
