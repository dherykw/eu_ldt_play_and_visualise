// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import { TFunction } from 'i18next';
import { ReactElement, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { IFilter } from '../../../config/interfaces';
import { APP_ROUTES } from '../../../config/routes.const';
import type { CrudViewProps } from '../../../crud/CrudView';
import CrudView from '../../../crud/CrudView';
import type { CrudState } from '../../../crud/crudReducer';
import { CRUD_STATE as CS } from '../../../crud/crudReducer';
import { ReportsFormData, ReportsModel } from '../../../models/reports.model';
import ReportsFilter from '../ReportsFilter';
import { ReportsFormAdapter } from '../ReportsForm/ReportsForm';
import { getReportsCrudViewText } from '../utils/reportsCrudView.utils';
import ReportsPageHeader from './ReportsPageHeader';

const ReportsFilterWithMap = (props: {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}) => (
  <ReportsFilter
    onFiltersChange={props.onFiltersChange}
    currentFilters={props.currentFilters}
    showMapFilter={true}
  />
);

const ReportsFilterWithoutMap = (props: {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}) => (
  <ReportsFilter
    onFiltersChange={props.onFiltersChange}
    currentFilters={props.currentFilters}
    showMapFilter={false}
  />
);

interface ReportsViewContainerProps {
  readonly state: CrudState<ReportsModel, ReportsFormData>;
  readonly pageTitle: string;
  readonly domainKey: string;
  readonly uiFlags: ReturnType<typeof import('../../../crud/getShowUI').getShowUI>;
  readonly pageActions: CrudViewProps<ReportsModel, ReportsFormData>['pageActions'];
  readonly activeSnackbars: CrudViewProps<ReportsModel, ReportsFormData>['activeSnackbars'];
  readonly listHookError: { code?: string; message?: string } | null;
  readonly loadErrorMessage?: string;
  readonly currentFilters: CrudViewProps<ReportsModel, ReportsFormData>['currentFilters'];
  readonly handlers: CrudViewProps<ReportsModel, ReportsFormData>['handlers'] & {
    readonly onSwitchToEdit: () => void;
    readonly onRemove: (record: ReportsModel) => void;
    readonly onConfirmRemove: () => void;
    readonly onExport: (id: string) => void | Promise<void>;
    readonly onInstanceHistory: (record: ReportsModel) => void;
  };
  readonly t: TFunction;
  readonly ListComponent: CrudViewProps<ReportsModel, ReportsFormData>['components']['List'];
  readonly showMapFilter?: boolean;
  readonly isAllReports?: boolean;
  readonly isExporting?: boolean;
  readonly pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  readonly currentPageSize?: number;
}

const ReportsViewContainer = function ReportsViewContainerComponent({
  state,
  pageTitle,
  domainKey,
  uiFlags,
  pageActions,
  activeSnackbars,
  listHookError,
  loadErrorMessage,
  currentFilters,
  handlers,
  t,
  ListComponent,
  showMapFilter = true,
  isAllReports = false,
  isExporting = false,
  pagination,
  currentPageSize,
}: ReportsViewContainerProps): ReactElement {
  const navigate = useNavigate();

  const components = useMemo(
    () => ({
      Filters: showMapFilter
        ? (props: {
            readonly onFiltersChange: (filters: IFilter[]) => void;
            readonly currentFilters: IFilter[];
            // eslint-disable-next-line react/jsx-props-no-spreading
          }) => <ReportsFilterWithMap {...props} />
        : ReportsFilterWithoutMap,
      List: ListComponent,
      FormComponent: ReportsFormAdapter,
    }),
    [showMapFilter, ListComponent],
  );

  const emptyStateConfig = useMemo(() => {
    if (isAllReports) {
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
    return undefined;
  }, [isAllReports, t, domainKey, navigate]);

  return (
    <Box>
      {state.status === CS.FORM_VIEW && state.current && (
        <ReportsPageHeader
          title={pageTitle}
          actions={{
            onEdit: handlers.onSwitchToEdit,
            onDelete: () => handlers.onRemove(state.current!),
            onConfirmDelete: handlers.onConfirmRemove,
            onExport: () => handlers.onExport(state.current!.id),
            onInstanceHistory: () => handlers.onInstanceHistory(state.current!),
          }}
          t={t}
          isExporting={isExporting}
        />
      )}
      <CrudView
        components={components}
        uiFlags={uiFlags}
        pageTitle={state.status === CS.FORM_VIEW ? '' : pageTitle}
        pageActions={pageActions}
        activeSnackbars={activeSnackbars}
        listHookError={listHookError}
        loadErrorMessage={loadErrorMessage}
        items={state.items}
        currentRecord={state.current ?? null}
        currentFilters={currentFilters}
        isMutating={state.isMutating}
        activeView={state.viewMode}
        showFormTitle={state.status !== CS.FORM_VIEW}
        handlers={handlers}
        text={getReportsCrudViewText(domainKey, t)}
        emptyState={emptyStateConfig}
        pagination={pagination}
        currentPageSize={currentPageSize}
        t={t}
      />
    </Box>
  );
};

export default ReportsViewContainer;
