// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import AddIcon from '@mui/icons-material/Add';
import { Box } from '@mui/material';
import { ReactElement, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { IFilter } from '../../config/interfaces';
import { APP_ROUTES, BREADCRUMBS } from '../../config/routes.const';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { createPageActionButton } from '../../crud/crud.utils';
import { CRUD_STATE as CS, type CrudStateType } from '../../crud/crudReducer';
import type { CrudViewProps, ListProps } from '../../crud/CrudView';
import CrudView from '../../crud/CrudView';
import { getShowUI } from '../../crud/getShowUI';
import { ReportsFormData as REFormData, ReportsModel as REModel } from '../../models/reports.model';
import ReportsPageHeader from './components/ReportsPageHeader';
import useReportsCrud from './hooks/useReportsCrud';
import ReportsFilter from './ReportsFilter';
import { ReportsFormAdapter } from './ReportsForm/ReportsForm';
import ReportsList from './ReportsList';
import { getReportsCrudViewHandlers, getReportsCrudViewText } from './utils/reportsCrudView.utils';
import { getReportsBreadcrumbLabel, getReportsPageTitle } from './utils/reportsPage.utils';

const DOMAIN = 'reports';
const domainKey = `domains.${DOMAIN}`;

const ReportsFilterWrapper = (props: {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
  readonly showMapFilter: boolean;
}) => (
  <ReportsFilter
    onFiltersChange={props.onFiltersChange}
    currentFilters={props.currentFilters}
    showMapFilter={props.showMapFilter}
  />
);

const VISIBLE_BUTTON_STATES = new Set([
  CS.EMPTY_VIEW,
  CS.LIST_VIEW,
  CS.LOAD_ERROR,
  CS.LOADING,
  CS.SAVING_NEW,
  CS.SAVING_EDIT,
  CS.DELETING,
  CS.CONFIRM_DEL,
] as const);

const DISABLED_BUTTON_STATES = new Set([
  CS.LOADING,
  CS.SAVING_NEW,
  CS.SAVING_EDIT,
  CS.DELETING,
  CS.CONFIRM_DEL,
] as const);

function isButtonVisible(status: CrudStateType): boolean {
  return VISIBLE_BUTTON_STATES.has(status as never);
}

function isButtonDisabled(status: CrudStateType): boolean {
  return DISABLED_BUTTON_STATES.has(status as never);
}

const getBreadcrumbs = (
  isAllReports: boolean,
  status: CrudStateType,
  mapName: string,
  mapId: string | undefined,
  reportName: string | undefined,
  t: (key: string) => string,
): Array<{ label: string; path?: string }> => {
  if (isAllReports) {
    const baseBreadcrumbs = [
      { label: t(BREADCRUMBS.ALL_REPORTS.label), path: BREADCRUMBS.ALL_REPORTS.path },
    ];

    const lastCrumbLabel = getReportsBreadcrumbLabel(status, domainKey, reportName, t);
    if (lastCrumbLabel) {
      return [...baseBreadcrumbs, { label: lastCrumbLabel }];
    }

    return baseBreadcrumbs;
  }

  const baseBreadcrumbs = [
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
  ];

  const lastCrumbLabel = getReportsBreadcrumbLabel(status, domainKey, reportName, t);
  if (lastCrumbLabel) {
    return [...baseBreadcrumbs, { label: lastCrumbLabel }];
  }

  return baseBreadcrumbs;
};

const Reports = function ReportsComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const navigate = useNavigate();
  const { mapId } = useParams<{ mapId?: string }>();
  const [mapName, setMapName] = useState<string>('');
  const { user } = useActiveSession();
  const isUserLoggedIn = !!user;

  const isAllReports = !mapId;
  if (mapId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mapId)) {
    throw new Error('Invalid map ID');
  }

  const crudData = useReportsCrud({
    mapId,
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

  useEffect(() => {
    const reportWithMap = state.items.find((item) => item.map?.name);
    if (reportWithMap?.map?.name) {
      setMapName(reportWithMap.map.name);
    }
  }, [state.items]);

  useEffect(() => {
    const breadcrumbs = getBreadcrumbs(
      isAllReports,
      state.status,
      mapName,
      mapId,
      state.current?.name,
      t,
    );
    setBreadcrumbs(breadcrumbs);
  }, [isAllReports, mapId, mapName, setBreadcrumbs, t, state.status, state.current?.name]);

  const pageActions = useCallback((): CrudViewProps<REModel, REFormData>['pageActions'] => {
    if (isAllReports) {
      return [];
    }

    if (!isUserLoggedIn) {
      return [];
    }

    if (!isButtonVisible(state.status)) {
      return [];
    }

    const disabled = isButtonDisabled(state.status);
    return [
      {
        ...createPageActionButton(t(`${domainKey}.create_button`), handlers.onNew, disabled),
        startIcon: <AddIcon />,
      },
    ];
  }, [isAllReports, isUserLoggedIn, t, handlers.onNew, state.status]);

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

  const reportsHomeTitle = t('domains.reports.home');
  const mapSpecificTitle = mapName ? `${reportsHomeTitle} ${mapName}` : reportsHomeTitle;
  const defaultTitle = isAllReports ? t('domains.reports.all_reports') : mapSpecificTitle;

  const pageTitle = getReportsPageTitle({
    status: state.status,
    domainKey,
    t,
    defaultTitle,
  });

  const DataListWithMapNames = useCallback(
    (props: ListProps<REModel>) => {
      const processedData = props.data.map((report) => {
        if (
          report.map?.name &&
          report.map.scope &&
          report.map.scope === 'PRIVATE' &&
          report.map.isOwner === false
        ) {
          const scopeLabel = t(`domains.maps.scopeTypes.${report.map.scope}`);
          return {
            ...report,
            map: {
              ...report.map,
              name: `${report.map.name} (${scopeLabel})`,
            },
          };
        }
        return report;
      });

      return (
        <ReportsList
          data={processedData}
          actions={props.actions}
          showMapColumn={true}
          pagination={props.pagination}
          currentPageSize={props.currentPageSize}
          onPageChange={props.onPageChange}
          onPageSizeChange={props.onPageSizeChange}
        />
      );
    },
    [t],
  );

  const FiltersComponent = useCallback(
    (props: {
      readonly onFiltersChange: (filters: IFilter[]) => void;
      readonly currentFilters: IFilter[];
    }) => (
      <ReportsFilterWrapper
        onFiltersChange={props.onFiltersChange}
        currentFilters={props.currentFilters}
        showMapFilter={isAllReports}
      />
    ),
    [isAllReports],
  );

  const ReportsListWithAuth = useCallback(
    (props: ListProps<REModel>) => (
      <ReportsList
        data={props.data}
        actions={props.actions}
        pagination={props.pagination}
        currentPageSize={props.currentPageSize}
        onPageChange={props.onPageChange}
        onPageSizeChange={props.onPageSizeChange}
      />
    ),
    [],
  );

  const components = useMemo(
    () => ({
      Filters: FiltersComponent,
      List: isAllReports ? DataListWithMapNames : ReportsListWithAuth,
      FormComponent: ReportsFormAdapter,
    }),
    [isAllReports, DataListWithMapNames, FiltersComponent, ReportsListWithAuth],
  );

  const emptyStateConfig = useMemo(() => {
    if (isAllReports) {
      if (!isUserLoggedIn) {
        return {
          title: t(`${domainKey}.all_reports_no_data`),
        };
      }
      return {
        title: t(`${domainKey}.all_reports_no_data`),
        description: (
          <>
            {t(`${domainKey}.all_reports_description`)}
            <br />
            {t(`${domainKey}.all_reports_action_hint`)}
          </>
        ),
        actionText: t(`${domainKey}.all_reports_button`),
        onActionClick: () => navigate(APP_ROUTES.MAPS),
      };
    }
    if (!isUserLoggedIn) {
      return {
        title: t(`${domainKey}.no_data`),
      };
    }
    return undefined;
  }, [isAllReports, isUserLoggedIn, t, navigate]);

  const crudHandlers = useMemo(
    () => ({
      ...getReportsCrudViewHandlers(handlers),
      onSwitchToEdit: handlers.onSwitchToEdit,
      onRemove: handlers.onRemove,
      onConfirmRemove: handlers.onConfirmRemove,
      onExport: handlers.onExport,
      onInstanceHistory: handlers.onInstanceHistory,
      ...(isAllReports && {
        onPageChange: handlers.onPageChange,
        onPageSizeChange: handlers.onPageSizeChange,
      }),
    }),
    [handlers, isAllReports],
  );

  const isReportReadOnly = state.current?.actions?.readOnly === true;

  return (
    <Box>
      {state.status === CS.FORM_VIEW && state.current && (
        <ReportsPageHeader
          title={pageTitle}
          actions={{
            ...(isUserLoggedIn &&
              !isReportReadOnly && {
                onEdit: handlers.onSwitchToEdit,
                onDelete: () => handlers.onRemove(state.current!),
                onConfirmDelete: handlers.onConfirmRemove,
              }),
            ...(isUserLoggedIn && {
              onExport: () => handlers.onExport(state.current!.id),
            }),
            ...(state.current.instances && state.current.instances > 0
              ? { onInstanceHistory: () => handlers.onInstanceHistory(state.current!) }
              : {}),
          }}
          t={t}
          isExporting={isExporting}
        />
      )}
      <CrudView
        components={components}
        uiFlags={uiFlags}
        pageTitle={state.status === CS.FORM_VIEW ? '' : pageTitle}
        pageActions={pageActions()}
        activeSnackbars={activeSnackbars}
        listHookError={listHookError}
        loadErrorMessage={formattedLoadError}
        items={state.items}
        currentRecord={state.current ?? null}
        currentFilters={currentFilters}
        isMutating={state.isMutating}
        activeView={state.viewMode}
        showFormTitle={state.status !== CS.FORM_VIEW}
        handlers={crudHandlers}
        text={getReportsCrudViewText(domainKey, t)}
        emptyState={emptyStateConfig}
        pagination={isAllReports ? pagination : undefined}
        currentPageSize={isAllReports ? currentPageSize : undefined}
        t={t}
      />
    </Box>
  );
};

export default Reports;
