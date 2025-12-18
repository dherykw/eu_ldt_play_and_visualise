// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useEffect, useMemo, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { Box } from '@mui/material';
import { getShowUI } from '../../crud/getShowUI';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { APP_ROUTES, BREADCRUMBS } from '../../config/routes.const';
import useReportsCrud from './hooks/useReportsCrud';
import { useMapNameResolver } from '../../hooks/useMapNameResolver';
import { ReportsModel as REModel, ReportsFormData as REFormData } from '../../models/reports.model';
import SearchFilter from '../../crud/SearchFilter';
import DataList from './ReportsList';
import { ReportsFormAdapter } from './ReportsForm/ReportsForm';
import { CRUD_STATE as CS } from '../../crud/crudReducer';
import CrudView from '../../crud/CrudView';
import type { CrudViewProps } from '../../crud/CrudView';
import { getReportsPageTitle, getReportsBreadcrumbLabel } from './utils/reportsPage.utils';
import ReportsPageHeader from './components/ReportsPageHeader';

const DOMAIN = 'reports';
const domainKey = `domains.${DOMAIN}`;

type CrudStateType = import('../../crud/crudReducer').CrudStateType;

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

const getReportsBreadcrumbs = (
  status: CrudStateType,
  mapName: string,
  mapId: string,
  reportName: string | undefined,
  t: (key: string) => string,
): Array<{ label: string; path?: string }> => {
  const baseBreadcrumbs = [
    {
      label: t(BREADCRUMBS.MAPS.label),
      path: BREADCRUMBS.MAPS.path,
    },
    {
      label: `${t('domains.reports.home')} ${mapName}`,
      path: APP_ROUTES.REPORTS.replace(':mapId', mapId),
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
  const { mapId } = useParams<{ mapId: string }>();

  const { mapName, isLoading: isLoadingMap } = useMapNameResolver(mapId);

  const crudData = useReportsCrud({
    mapId,
    domainKey,
  });
  const { state, currentFilters, showFilters, activeSnackbars, listHookError, handlers } = crudData;

  useEffect(() => {
    if (mapId && !isLoadingMap) {
      const breadcrumbs = getReportsBreadcrumbs(
        state.status,
        mapName,
        mapId,
        state.current?.name,
        t,
      );
      setBreadcrumbs(breadcrumbs);
    }
  }, [mapId, mapName, setBreadcrumbs, t, state.status, state.current?.name, isLoadingMap]);

  const pageActions = useCallback((): CrudViewProps<REModel, REFormData>['pageActions'] => {
    if (!isButtonVisible(state.status)) {
      return [];
    }

    const disabled = isButtonDisabled(state.status);
    return [
      {
        label: t(`${domainKey}.create`),
        onClick: handlers.onNew,
        variant: 'contained',
        color: 'primary',
        disabled,
        sx: { opacity: disabled ? 0.5 : 1 },
      },
    ];
  }, [t, handlers.onNew, state.status]);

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

  const defaultTitle = `${t('domains.reports.home')} ${mapName ?? t('common.unknown_map')}`;
  const pageTitle = getReportsPageTitle({
    status: state.status,
    domainKey,
    t,
    defaultTitle,
  });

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
          List: DataList,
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

export default Reports;
