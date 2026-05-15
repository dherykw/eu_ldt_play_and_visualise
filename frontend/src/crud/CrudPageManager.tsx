// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import AddIcon from '@mui/icons-material/Add';
import { ReactElement, ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Crumb } from '../config/interfaces';
import { ACCESS_PERMISSIONS } from '../config/routes.const';
import { useActiveSession } from '../context/ActiveSessionContext';
import { useCrudPage } from '../hooks/useCrudPage';
import CrudView from './CrudView';
import type { CrudPageConfig } from './types';

interface CrudPageWrapperProps<TModel extends { id: string }, TFormData> {
  readonly domain: string | (() => string);
  readonly domainKey: string;
  readonly breadcrumb: { label: string; path: string };
  readonly components: CrudPageConfig<TModel, TFormData>['components'];
  readonly customHandlers?: CrudPageConfig<TModel, TFormData>['customHandlers'];
  readonly viewMode?: 'list' | 'kanban';
  readonly hasKanbanView?: boolean;
  readonly parentBreadcrumbs?: Crumb[];
  readonly pageTitleOverride?: string;
  readonly contextWrapper?: (children: ReactNode) => ReactElement;
  readonly recordLoader?: {
    recordId: string;
    loadById: (id: string) => Promise<TModel>;
    onNotFound: () => void;
  };
}

export function CrudPageManager<TModel extends { id: string }, TFormData>({
  domain,
  domainKey,
  breadcrumb,
  components,
  customHandlers,
  viewMode = 'list',
  hasKanbanView = false,
  parentBreadcrumbs,
  pageTitleOverride,
  contextWrapper,
  recordLoader,
}: CrudPageWrapperProps<TModel, TFormData>): ReactElement {
  const { t } = useTranslation();

  const domainValue = typeof domain === 'function' ? domain() : domain;

  const config: CrudPageConfig<TModel, TFormData> = useMemo(
    () => ({
      domain: domainValue,
      domainKey,
      breadcrumb: {
        label: t(breadcrumb.label),
        path: breadcrumb.path,
      },
      components,
      viewMode,
      hasKanbanView,
      pagination: {
        enableServerPagination: true,
        initialPage: 1,
        initialPageSize: 10,
      },
      customHandlers,
      parentBreadcrumbs,
      pageTitleOverride,
      isReadOnlyView: !!recordLoader,
      recordLoader,
    }),
    [
      t,
      domainValue,
      domainKey,
      breadcrumb,
      components,
      viewMode,
      hasKanbanView,
      customHandlers,
      parentBreadcrumbs,
      pageTitleOverride,
      recordLoader,
    ],
  );

  const { crudViewProps } = useCrudPage<TModel, TFormData>(config);

  const { user } = useActiveSession();
  const canCreate =
    user?.roles?.some((role) =>
      ([ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN] as string[]).includes(role),
    ) ?? false;

  const emptyStateConfig = useMemo(() => {
    if (!canCreate) {
      return {
        title: t(`${domainKey}.no_data`),
      };
    }
    return undefined;
  }, [canCreate, t, domainKey]);

  const enhancedPageActions = useMemo(
    () =>
      crudViewProps.pageActions.map((action) => ({
        ...action,
        startIcon: <AddIcon />,
      })),
    [crudViewProps.pageActions],
  );

  const crudView = (
    <CrudView
      components={crudViewProps.components}
      uiFlags={crudViewProps.uiFlags}
      pageTitle={crudViewProps.pageTitle}
      pageActions={enhancedPageActions}
      activeSnackbars={crudViewProps.activeSnackbars}
      listHookError={crudViewProps.listHookError}
      loadErrorMessage={crudViewProps.loadErrorMessage}
      items={crudViewProps.items}
      currentRecord={crudViewProps.currentRecord}
      currentFilters={crudViewProps.currentFilters}
      isMutating={crudViewProps.isMutating}
      dependencies={crudViewProps.dependencies}
      activeView={crudViewProps.activeView}
      pagination={crudViewProps.pagination}
      currentPageSize={crudViewProps.currentPageSize}
      handlers={crudViewProps.handlers}
      text={crudViewProps.text}
      emptyState={emptyStateConfig}
      t={crudViewProps.t}
    />
  );

  return contextWrapper ? contextWrapper(crudView) : crudView;
}
