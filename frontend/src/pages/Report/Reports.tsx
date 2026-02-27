// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import AddIcon from '@mui/icons-material/Add';
import { ReactElement, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { APP_ROUTES, BREADCRUMBS } from '../../config/routes.const';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { createPageActionButton } from '../../crud/crud.utils';
import { CRUD_STATE as CS } from '../../crud/crudReducer';
import type { CrudViewProps } from '../../crud/CrudView';
import { getShowUI } from '../../crud/getShowUI';
import { ReportsFormData as REFormData, ReportsModel as REModel } from '../../models/reports.model';
import { sanitizeId } from '../../utils/securityUtils';
import ReportsViewContainer from './components/ReportsViewContainer';
import useReportsCrud from './hooks/useReportsCrud';
import DataList from './ReportsList';
import { getReportsCrudViewHandlers } from './utils/reportsCrudView.utils';
import { getReportsBreadcrumbLabel, getReportsPageTitle } from './utils/reportsPage.utils';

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
      label: mapName,
      path: `${APP_ROUTES.MAPS_VISUALISATION}/${mapId}`,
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
  const [mapName, setMapName] = useState<string>('');

  const sanitizedMapId = sanitizeId(mapId);

  if (!sanitizedMapId || !/^[0-9a-f-]{36}$/i.test(sanitizedMapId)) {
    throw new Error('Invalid map ID');
  }

  const crudData = useReportsCrud({
    mapId: sanitizedMapId,
    domainKey,
  });
  const { state, currentFilters, activeSnackbars, listHookError, handlers, isExporting } = crudData;

  useEffect(() => {
    const reportWithMap = state.items.find((item) => item.map?.name);
    if (reportWithMap?.map?.name) {
      const mapScope = reportWithMap.map.scope;
      const name = reportWithMap.map.name;
      if (mapScope && mapScope !== 'PUBLIC') {
        const scopeLabel = t(`domains.maps.scopeTypes.${mapScope}`);
        setMapName(`${name} (${scopeLabel})`);
      } else {
        setMapName(name);
      }
    }
  }, [state.items, t]);

  useEffect(() => {
    if (mapId) {
      const breadcrumbs = getReportsBreadcrumbs(
        state.status,
        mapName,
        mapId,
        state.current?.name,
        t,
      );
      setBreadcrumbs(breadcrumbs);
    }
  }, [mapId, mapName, setBreadcrumbs, t, state.status, state.current?.name]);

  const pageActions = useCallback((): CrudViewProps<REModel, REFormData>['pageActions'] => {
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
  }, [t, handlers.onNew, state.status]);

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

  const defaultTitle = `${t('domains.reports.home')}${mapName ? ` ${mapName}` : ''}`;
  const pageTitle = getReportsPageTitle({
    status: state.status,
    domainKey,
    t,
    defaultTitle,
  });

  return (
    <ReportsViewContainer
      state={state}
      pageTitle={pageTitle}
      domainKey={domainKey}
      uiFlags={uiFlags}
      pageActions={pageActions()}
      activeSnackbars={activeSnackbars}
      listHookError={listHookError as { code?: string; message?: string } | null}
      currentFilters={currentFilters}
      handlers={{
        ...getReportsCrudViewHandlers(handlers),
        onSwitchToEdit: handlers.onSwitchToEdit,
        onRemove: handlers.onRemove,
        onConfirmRemove: handlers.onConfirmRemove,
        onExport: handlers.onExport,
      }}
      isExporting={isExporting}
      t={t}
      ListComponent={DataList}
      showMapFilter={false}
    />
  );
};

export default Reports;
