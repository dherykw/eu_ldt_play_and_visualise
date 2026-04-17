// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import type { CrudViewProps, FiltersProps, ListProps } from './CrudView';
import type { CrudStateType } from './crudReducer';
import type { FormComponentRenderProps } from '../components/Forms/FormManager';
import type { Crumb } from '../config/interfaces';

export interface CrudPageConfig<TModel, TFormData> {
  domain: string | (() => string);
  domainKey: string;
  breadcrumb: {
    label: string;
    path: string;
  };
  components: {
    Filters: React.ComponentType<FiltersProps>;
    List: React.ComponentType<ListProps<TModel>>;
    FormComponent: React.ComponentType<FormComponentRenderProps<TFormData>>;
    kanbanViewComponent?: React.ComponentType<ListProps<TModel>>;
  };
  viewMode?: 'list' | 'kanban';
  hasKanbanView?: boolean;
  pagination?: {
    enableServerPagination?: boolean;
    initialPage?: number;
    initialPageSize?: number;
  };
  customHandlers?: {
    [key: string]: (record: TModel) => void | Promise<void>;
  };
  successMessages?: {
    create: string;
    edit: string;
    delete: string;
  };
  parentBreadcrumbs?: Crumb[];
  pageTitleOverride?: string;
  isReadOnlyView?: boolean;
  recordLoader?: {
    recordId: string;
    loadById: (id: string) => Promise<TModel>;
    onNotFound: () => void;
  };
}

export interface CrudPageResult<TModel, TFormData> {
  crudViewProps: CrudViewProps<TModel, TFormData>;
  utils: {
    reloadList: () => void;
    status: CrudStateType;
    isLoading: boolean;
    isMutating: boolean;
  };
}
