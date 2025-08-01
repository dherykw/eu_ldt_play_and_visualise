import React, { ReactElement } from 'react';
import { Box, Typography, Alert } from '@mui/material';
import PageHeader from '../components/Pages/PageHeader';
import type { ActionButtonProps } from '../components/Pages/PageHeader';
import EmptyState from '../components/Pages/NoRecords';
import PVConfirmDelete from '../components/Forms/PVConfirmDelete';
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
  actions?: ListActions<TModel>;
}
export interface MutationsProps<TModel, TFormData> {
  recordToManage: TModel | null;
  onFormSubmit: (formData: TFormData) => void;
  onClosePanel: () => void;
  onFormChange: (formData: TFormData) => void;
  isParentLoading: boolean;
  isFormOpen: boolean;
}

export interface CrudViewProps<TModel, TFormData> {
  components: {
    Filters: React.ComponentType<FiltersProps>;
    List: React.ComponentType<ListProps<TModel>>;
    Mutations: React.ComponentType<MutationsProps<TModel, TFormData>>;
    kanbanViewComponent?: React.ComponentType<ListProps<TModel>>;
  };
  uiFlags: {
    showList: boolean;
    showFilters: boolean;
    showEmpty: boolean;
    showForm: boolean;
    showDeleteConfirm: boolean;
    showLoadError: boolean;
    showKanbanView: boolean;
  };
  pageTitle: string;
  pageActions: ActionButtonProps[];
  activeSnackbars: (PVSnackbarProps & { id: string })[];
  listHookError: ApiError | null;
  items: TModel[];
  currentRecord: TModel | null;
  currentFilters: IFilter[];
  isMutating: boolean;
  handlers: {
    onToggleFilters: () => void;
    onFiltersChange: (filters: IFilter[]) => void;
    onNew: () => void;
    onEdit: (record: TModel) => void;
    onRemove: (record: TModel) => void;
    onSave: (formData: TFormData) => void;
    onFormChange: (formData: TFormData) => void;
    onClosePanel: () => void;
    onConfirmRemove: () => void;
    onCancelRemove: () => void;
    onToggleView?: () => void;
  };
  text: {
    domain: string;
    deleteTitle: string;
    deleteBody: string;
  };
  t: (key: string) => string;
  activeView: 'list' | 'kanban';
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
}: CrudViewProps<TModel, TFormData>): ReactElement {
  const { Filters, List, Mutations } = components;
  const showList = uiFlags.showList || uiFlags.showKanbanView;

  return (
    <Box data-testid={`${text.domain}-container`}>
      <article className="main-page-article" data-testid="main-page-article">
        <PageHeader
          title={pageTitle}
          onToggleFilters={handlers.onToggleFilters}
          showFilterIcon={components.Filters && components.Filters !== undefined && showList}
          actions={pageActions}
          onToggleView={
            uiFlags.showList || uiFlags.showKanbanView ? handlers.onToggleView : undefined
          }
          currentView={activeView}
          data-testid={`${text.domain}-page-header`}
        />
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

        {uiFlags.showList && (
          <List
            data={items}
            checkboxSelection
            actions={{ onEdit: handlers.onEdit, onRemove: handlers.onRemove }}
          />
        )}
        {!uiFlags.showList && uiFlags.showKanbanView && components.kanbanViewComponent && (
          <components.kanbanViewComponent
            data={items}
            checkboxSelection
            actions={{ onEdit: handlers.onEdit, onRemove: handlers.onRemove }}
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

export default CrudView;
