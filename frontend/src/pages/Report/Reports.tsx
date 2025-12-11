// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useEffect, useState, useMemo, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { getShowUI } from '../../crud/getShowUI';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { APP_ROUTES, BREADCRUMBS } from '../../config/routes.const';
import useList from '../../hooks/useList';
import useReportsCrud from '../../hooks/useReportsCrud';
import { ReportsModel as DSModel, ReportsFormData as DSFormData } from '../../models/reports.model';
import { MapsModel as MapModel } from '../../models/maps.model';
import SearchFilter from '../../crud/SearchFilter';
import DataList from './ReportsList';
import { CRUD_STATE as CS } from '../../crud/crudReducer';
import { useApiService } from '../../context/ApiServiceContext';
import CrudView from '../../crud/CrudView';
import type { CrudViewProps, MutationsProps } from '../../crud/CrudView';
import ReportsMutations from './ReportsMutations';
import FormViewButtons from '../../components/Forms/FormViewButtons';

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
    BREADCRUMBS.MAPS,
    {
      label: `${t('domains.reports.home')} ${mapName}`,
      path: APP_ROUTES.REPORTS.replace(':mapId', mapId),
    },
  ];

  if (status === CS.FORM_NEW || status === CS.NEW_ERROR) {
    return [...baseBreadcrumbs, { label: t(`${domainKey}.create`) }];
  }
  if (status === CS.FORM_EDIT || status === CS.EDIT_ERROR) {
    return [...baseBreadcrumbs, { label: t(`${domainKey}.edit`) }];
  }
  if (status === CS.FORM_VIEW) {
    return [...baseBreadcrumbs, { label: reportName || t('common.details') }];
  }

  return baseBreadcrumbs;
};

const Reports = function ReportsComponent(): ReactElement {
  const { t } = useTranslation();
  const { setBreadcrumbs } = useBreadcrumb();
  const apiService = useApiService();
  const { mapId } = useParams<{ mapId: string }>();

  const [mapName, setMapName] = useState<string>('');
  const [isLoadingMap, setIsLoadingMap] = useState<boolean>(true);

  const crudData = useReportsCrud({
    mapId,
    domainKey,
  });
  const { state, currentFilters, showFilters, activeSnackbars, listHookError, handlers } = crudData;

  const {
    data: allMapsData,
    error: allMapsError,
    loading: allMapsLoading,
    setTrigger: setMapsTrigger,
  } = useList<MapModel>(apiService, 'maps');

  useEffect(() => {
    setMapsTrigger(Date.now());
  }, [setMapsTrigger]);

  useEffect(() => {
    if (allMapsLoading) return;

    if ((allMapsError ?? !mapId) || !allMapsData || allMapsData.length === 0) {
      setMapName(t('common.unknown_map'));
      setIsLoadingMap(false);
      return;
    }

    const currentMap = allMapsData.find((map) => map.id === mapId);
    setMapName(currentMap ? currentMap.name : t('common.unknown_map'));
    setIsLoadingMap(false);
  }, [allMapsData, mapId, allMapsError, allMapsLoading, t]);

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

  const pageActions = useCallback((): CrudViewProps<DSModel, DSFormData>['pageActions'] => {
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

  let pageTitle = `${t('domains.reports.home')} ${mapName || t('common.unknown_map')}`;
  let pageTitleActions: React.ReactNode = null;

  if (state.status === CS.FORM_NEW || state.status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if (state.status === CS.FORM_EDIT || state.status === CS.EDIT_ERROR) {
    pageTitle = t(`${domainKey}.edit`);
  } else if (state.status === CS.FORM_VIEW) {
    pageTitle = t(`${domainKey}.report_details`);
    pageTitleActions = (
      <FormViewButtons
        onEdit={handlers.onSwitchToEdit}
        onDelete={() => state.current && handlers.onRemove(state.current)}
        onExport={async () => {
          if (state.current) {
            await handlers.onExport(state.current.id);
          }
        }}
      />
    );
  }

  return (
    <CrudView
      components={{
        Filters: SearchFilter,
        List: DataList,
        Mutations: ReportsMutations as React.ComponentType<MutationsProps<DSModel, DSFormData>>,
      }}
      uiFlags={uiFlags}
      pageTitle={pageTitle}
      pageTitleActions={pageTitleActions}
      pageActions={pageActions()}
      activeSnackbars={activeSnackbars}
      listHookError={listHookError as { code?: string; message?: string } | null}
      items={state.items}
      currentRecord={state.current ?? null}
      currentFilters={currentFilters}
      isMutating={state.isMutating}
      activeView={state.viewMode}
      handlers={{
        onToggleFilters: handlers.onToggleFilters,
        onFiltersChange: handlers.onFiltersChange,
        onNew: handlers.onNew,
        onSave: handlers.onSave,
        onFormChange: handlers.onFormChange,
        onClosePanel: handlers.onClosePanel,
        onConfirmRemove: handlers.onConfirmRemove,
        onCancelRemove: handlers.onCancelRemove,
        onSwitchToEdit: handlers.onSwitchToEdit,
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
      formMode={state.status === CS.FORM_VIEW ? 'view' : 'edit'}
    />
  );
};

export default Reports;
