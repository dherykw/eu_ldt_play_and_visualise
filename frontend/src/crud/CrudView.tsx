// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Alert, Box, Typography } from '@mui/material';
import React, { ReactElement } from 'react';
import PVConfirmDelete from '../components/Forms/PVConfirmDelete';
import EmptyState from '../components/Pages/NoRecords';
import type { ActionButtonProps } from '../components/Pages/PageHeader';
import PageHeader from '../components/Pages/PageHeader';
import PVSnackbar, { PVSnackbarProps } from '../components/PVSnackbar/PVSnackbar';
import { IFilter } from '../config/interfaces';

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
}
export interface MutationsProps<TModel, TFormData> {
  recordToManage: TModel | null;
  onFormSubmit: (formData: TFormData) => void;
  onClosePanel: () => void;
  onFormChange: (formData: TFormData) => void;
  isParentLoading: boolean;
  isFormOpen: boolean;
  formMode?: 'edit' | 'view';
  onSwitchToEdit?: () => void;
  onRemove?: (record: TModel) => void;
}

export interface CrudViewProps<TModel, TFormData> {
  readonly components: {
    Filters: React.ComponentType<FiltersProps>;
    List: React.ComponentType<ListProps<TModel>>;
    Mutations: React.ComponentType<MutationsProps<TModel, TFormData>>;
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
  readonly items: TModel[];
  readonly currentRecord: TModel | null;
  readonly currentFilters: IFilter[];
  readonly isMutating: boolean;
  readonly handlers: {
    onToggleFilters: () => void;
    onFiltersChange: (filters: IFilter[]) => void;
    onNew: () => void;
    onSave: (formData: TFormData) => void;
    onFormChange: (formData: TFormData) => void;
    onClosePanel: () => void;
    onConfirmRemove: () => void;
    onCancelRemove: () => void;
    onToggleView?: () => void;
    onSwitchToEdit?: () => void;
    listActions: ListActions<TModel>;
  };
  readonly text: {
    domain: string;
    deleteTitle: string;
    deleteBody: string;
  };
  readonly t: (key: string) => string;
  readonly activeView: 'list' | 'kanban';
  readonly showPageHeader?: boolean;
  readonly formMode?: 'edit' | 'view';
  readonly pageTitleActions?: React.ReactNode;
}

function CrudView<TModel, TFormData>({
  components,
  uiFlags,
  pageTitle,
  pageActions,
  activeSnackbars,
  listHookError,
  items,
  currentRecord,
  currentFilters,
  isMutating,
  handlers,
  text,
  t,
  activeView,
  showPageHeader,
  formMode,
  pageTitleActions,
}: CrudViewProps<TModel, TFormData>): ReactElement {
  const { Filters, List, Mutations } = components;
  const showList = uiFlags.showList || uiFlags.showKanbanView;

  return (
    <Box data-testid={`${text.domain}-container`}>
      <article className="main-page-article" data-testid="main-page-article">
        {!showPageHeader && (
          <PageHeader
            title={pageTitle}
            titleActions={pageTitleActions}
            onToggleFilters={handlers.onToggleFilters}
            showFilterIcon={components.Filters && components.Filters !== undefined && showList}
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
              padding: '24px 24px 16px 24px',
              margin: '0 -24px',
            }}
          />
        )}
        {activeSnackbars.map((snackbar) => (
          <PVSnackbar key={snackbar.id} severity={snackbar.severity} message={snackbar.message} />
        ))}

        {uiFlags.showFilters && (
          <Filters onFiltersChange={handlers.onFiltersChange} currentFilters={currentFilters} />
        )}

        {uiFlags.showLoadError && listHookError && (
          <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', mt: 2 }}>
            <Alert severity="error" sx={{ borderRadius: '8px' }}>
              <Typography variant="body1">
                Error: {listHookError?.code} - {listHookError?.message}
              </Typography>
            </Alert>
          </Box>
        )}

        {uiFlags.showEmpty && (
          <EmptyState
            title={t(`domains.${text.domain}.no_data`)}
            description={t(`domains.${text.domain}.click_new`)}
            actionText={t(`domains.${text.domain}.create`)}
            onActionClick={handlers.onNew}
            minHeight="50vh"
          />
        )}

        {uiFlags.showList && <List data={items} checkboxSelection actions={handlers.listActions} />}
        {!uiFlags.showList && uiFlags.showKanbanView && components.kanbanViewComponent && (
          <components.kanbanViewComponent
            data={items}
            checkboxSelection
            actions={handlers.listActions}
          />
        )}

        {uiFlags.showForm && (
          <Mutations
            recordToManage={currentRecord}
            onFormSubmit={handlers.onSave}
            onClosePanel={handlers.onClosePanel}
            onFormChange={handlers.onFormChange}
            isParentLoading={isMutating}
            isFormOpen={uiFlags.showForm}
            formMode={formMode}
            onSwitchToEdit={handlers.onSwitchToEdit}
            onRemove={handlers.listActions.onRemove}
          />
        )}

        {uiFlags.showDeleteConfirm && (
          <PVConfirmDelete
            open
            title={text.deleteTitle}
            content={text.deleteBody}
            onCancel={handlers.onCancelRemove}
            onConfirm={handlers.onConfirmRemove}
            data-testid={`domains.${text.domain}-delete-dialog`}
          />
        )}
      </article>
    </Box>
  );
}

CrudView.defaultProps = {
  showPageHeader: true,
};

export default CrudView;
