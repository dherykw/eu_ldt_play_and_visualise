// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useCallback, useEffect, useState, useMemo, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { getShowUI } from '../../crud/getShowUI';
import { useBreadcrumb } from '../../context/BreadcrumbContext';
import { BREADCRUMBS } from '../../config/routes.const';
import useList from '../../hooks/useList';
import useAllReportsCrud from '../../hooks/useAllReportsCrud';
import { ReportsModel as DSModel, ReportsFormData as DSFormData } from '../../models/reports.model';
import { MapsModel as MapModel } from '../../models/maps.model';
import SearchFilter from '../../crud/SearchFilter';
import AllReportsList from './AllReportsList';
import { CRUD_STATE as CS } from '../../crud/crudReducer';
import { useApiService } from '../../context/ApiServiceContext';
import CrudView from '../../crud/CrudView';
import type { CrudViewProps, MutationsProps, ListActions } from '../../crud/CrudView';
import ReportsMutations from './ReportsMutations';
import FormViewButtons from '../../components/Forms/FormViewButtons';

const DOMAIN = 'reports';
const domainKey = `domains.${DOMAIN}`;

type CrudStateType = import('../../crud/crudReducer').CrudStateType;

const getAllReportsBreadcrumbs = (
  status: CrudStateType,
  reportName: string | undefined,
  t: (key: string) => string,
): Array<{ label: string; path?: string }> => {
  const baseBreadcrumbs = [BREADCRUMBS.ALL_REPORTS];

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

  let pageTitle = t('domains.reports.all_reports');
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
    <CrudView
      components={{
        Filters: SearchFilter,
        List: DataListWithMapNames,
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

export default AllReports;
