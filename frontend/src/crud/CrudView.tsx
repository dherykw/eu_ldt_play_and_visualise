// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { Box } from '@mui/material';
import React, { ReactElement } from 'react';
import ErrorDisplay from '../components/ErrorDisplay/ErrorDisplay';
import type { FormComponentRenderProps } from '../components/Forms/FormManager';
import FormManager from '../components/Forms/FormManager';
import PVConfirmDeleteWrapper from '../components/Forms/PVConfirmDeleteWrapper';
import EmptyState from '../components/Pages/NoRecords';
import type { ActionButtonProps } from '../components/Pages/PageHeader';
import PageHeader from '../components/Pages/PageHeader';
import PVSnackbar, { PVSnackbarProps } from '../components/PVSnackbar/PVSnackbar';
import { IFilter } from '../config/interfaces';
import { DependencyResponse } from '../types/dependencies.types';

type ApiError = { code?: string; message?: string };

export interface FiltersProps {
  onFiltersChange: (filters: IFilter[]) => void;
  currentFilters: IFilter[];
}
export interface ListActions<TModel> {
  [key: string]: ((record: TModel) => void) | undefined;
}

export interface ListProps<TModel> {
  data: TModel[];
  checkboxSelection: boolean;
  actions: ListActions<TModel>;
  pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  currentPageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export interface CrudViewProps<TModel, TFormData> {
  readonly components: {
    Filters: React.ComponentType<FiltersProps>;
    List: React.ComponentType<ListProps<TModel>>;
    FormComponent?: React.ComponentType<FormComponentRenderProps<TFormData>>;
    kanbanViewComponent?: React.ComponentType<ListProps<TModel>>;
  };
  readonly uiFlags: {
    showList: boolean;
    showFilters: boolean;
    showEmpty: boolean;
    showForm: boolean;
    showDeleteConfirm: boolean;
    showLoadError: boolean;
    showKanbanView: boolean;
  };
  readonly pageTitle: string;
  readonly pageActions: ActionButtonProps[];
  readonly activeSnackbars: (PVSnackbarProps & { id: string })[];
  readonly listHookError: ApiError | null;
  readonly loadErrorMessage?: string;
  readonly items: TModel[];
  readonly currentRecord: TModel | null;
  readonly currentFilters: IFilter[];
  readonly isMutating: boolean;
  readonly dependencies?: DependencyResponse | null;
  readonly pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  readonly currentPageSize?: number;
  readonly handlers: {
    onFiltersChange: (filters: IFilter[]) => void;
    onNew: () => void;
    onSave: (formData: TFormData) => void;
    onFormChange: (formData: TFormData) => void;
    onClosePanel: () => void;
    onConfirmRemove: () => void;
    onCancelRemove: () => void;
    onToggleView?: () => void;
    onPageChange?: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
    listActions: ListActions<TModel>;
  };
  readonly text: {
    domain: string;
    deleteTitle: string;
    deleteBody: string | React.ReactNode;
  };
  readonly emptyState?: {
    title?: string;
    description?: string | React.ReactNode;
    actionText?: string;
    onActionClick?: () => void;
  };
  readonly t: (key: string) => string;
  readonly activeView: 'list' | 'kanban';
  readonly showFormTitle?: boolean;
}

function CrudView<TModel, TFormData>({
  components,
  uiFlags,
  pageTitle,
  pageActions,
  activeSnackbars,
  listHookError,
  loadErrorMessage,
  items,
  currentRecord,
  currentFilters,
  isMutating,
  dependencies,
  pagination,
  currentPageSize,
  handlers,
  text,
  emptyState,
  t,
  activeView,
  showFormTitle = true,
}: CrudViewProps<TModel, TFormData>): ReactElement {
  const { Filters, List, FormComponent } = components;
  const showList = uiFlags.showList || uiFlags.showKanbanView;

  return (
    <Box data-testid={`${text.domain}-container`}>
      <article className="main-page-article" data-testid="main-page-article">
        {(showList || uiFlags.showEmpty) && (
          <PageHeader
            title={pageTitle}
            actions={pageActions}
            onToggleView={
              uiFlags.showList || uiFlags.showKanbanView ? handlers.onToggleView : undefined
            }
            currentView={activeView}
            data-testid={`${text.domain}-page-header`}
            sx={{
              position: 'sticky',
              top: 0,
              background: '#fff',
              zIndex: 10,
              padding: '24px 24px 20px 24px',
              margin: '0 -24px',
            }}
          />
        )}
        {!listHookError &&
          activeSnackbars.map((snackbar) => (
            <PVSnackbar key={snackbar.id} severity={snackbar.severity} message={snackbar.message} />
          ))}

        {uiFlags.showFilters && (
          <Filters onFiltersChange={handlers.onFiltersChange} currentFilters={currentFilters} />
        )}

        {uiFlags.showLoadError && listHookError && (
          <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', mt: 2 }}>
            <ErrorDisplay errorMessage={loadErrorMessage ?? `Error: ${listHookError?.message}`} />
          </Box>
        )}

        {uiFlags.showEmpty && (
          <EmptyState
            icon={
              <ErrorOutlineOutlinedIcon
                sx={{
                  fontSize: '24px',
                  color: '#7F8589',
                }}
              />
            }
            title={emptyState?.title ?? t(`domains.${text.domain}.no_data`)}
            description={emptyState?.description ?? t(`domains.${text.domain}.click_new`)}
            actionText={emptyState?.actionText ?? t(`domains.${text.domain}.create`)}
            onActionClick={emptyState?.onActionClick ?? handlers.onNew}
            minHeight="50vh"
          />
        )}

        {uiFlags.showList && (
          <List
            data={items}
            checkboxSelection
            actions={handlers.listActions}
            pagination={pagination}
            currentPageSize={currentPageSize}
            onPageChange={handlers.onPageChange}
            onPageSizeChange={handlers.onPageSizeChange}
          />
        )}
        {!uiFlags.showList && uiFlags.showKanbanView && components.kanbanViewComponent && (
          <components.kanbanViewComponent
            data={items}
            checkboxSelection
            actions={handlers.listActions}
            pagination={pagination}
            currentPageSize={currentPageSize}
            onPageChange={handlers.onPageChange}
            onPageSizeChange={handlers.onPageSizeChange}
          />
        )}

        {uiFlags.showForm && FormComponent && (
          <FormManager
            FormComponent={FormComponent}
            initialData={currentRecord}
            onSubmit={handlers.onSave}
            isLoading={isMutating}
            isOpen={uiFlags.showForm}
            onRequestClose={handlers.onClosePanel}
            onChange={handlers.onFormChange}
            formTitle={showFormTitle ? pageTitle : ''}
          />
        )}

        {uiFlags.showDeleteConfirm && (
          <PVConfirmDeleteWrapper
            open
            title={text.deleteTitle}
            content={text.deleteBody}
            onCancel={handlers.onCancelRemove}
            onConfirm={handlers.onConfirmRemove}
            dependencies={dependencies}
            domain={text.domain}
            data-testid={`domains.${text.domain}-delete-dialog`}
          />
        )}
      </article>
    </Box>
  );
}

export default CrudView;
