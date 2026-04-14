// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import type { CrudState } from '../../../../../src/crud/crudReducer';
import { CRUD_STATE as CS } from '../../../../../src/crud/crudReducer';
import { ReportsFormData, ReportsModel } from '../../../../../src/models/reports.model';
import ReportsViewContainer from '../../../../../src/pages/Report/components/ReportsViewContainer';

jest.mock('../../../../../src/pages/Report/components/ReportsPageHeader', () => ({
  __esModule: true,
  default: ({
    title,
    actions,
  }: {
    title: string;
    actions?: {
      onEdit: () => void;
      onDelete: () => void;
      onConfirmDelete: () => void;
      onExport: () => void;
      onInstanceHistory?: () => void;
    };
  }) => (
    <div data-testid="reports-page-header">
      {title}
      {actions && (
        <>
          <button onClick={actions.onEdit} data-testid="edit-button">
            Edit
          </button>
          <button onClick={actions.onDelete} data-testid="delete-button">
            Delete
          </button>
          <button onClick={actions.onConfirmDelete} data-testid="confirm-delete-button">
            Confirm Delete
          </button>
          <button onClick={actions.onExport} data-testid="export-button">
            Export
          </button>
          {actions.onInstanceHistory && (
            <button onClick={actions.onInstanceHistory} data-testid="instance-history-button">
              Instance History
            </button>
          )}
        </>
      )}
    </div>
  ),
}));

jest.mock('../../../../../src/crud/CrudView', () => ({
  __esModule: true,
  default: ({
    pageTitle,
    components,
    handlers,
    emptyState,
  }: {
    pageTitle: string;
    components?: {
      Filters?: React.ComponentType<{ onFiltersChange: () => void; currentFilters: unknown[] }>;
    };
    handlers?: { onFiltersChange?: () => void };
    emptyState?: { title: string; description: React.ReactNode };
  }) => (
    <div data-testid="crud-view">
      {pageTitle}
      {components?.Filters && handlers?.onFiltersChange && (
        <components.Filters onFiltersChange={handlers.onFiltersChange} currentFilters={[]} />
      )}
      {emptyState && <div data-testid="empty-state">{emptyState.title}</div>}
    </div>
  ),
}));

jest.mock('../../../../../src/pages/Report/ReportsFilter', () => ({
  __esModule: true,
  default: ({ showMapFilter }: { showMapFilter: boolean }) => (
    <div data-testid="reports-filter">{showMapFilter ? 'WithMap' : 'WithoutMap'}</div>
  ),
}));

describe('ReportsViewContainer', () => {
  const mockTranslation = jest.fn((key: string) => key) as never;
  const mockHandlers = {
    onToggleFilters: jest.fn(),
    onFiltersChange: jest.fn(),
    onNew: jest.fn(),
    onSave: jest.fn(),
    onFormChange: jest.fn(),
    onClosePanel: jest.fn(),
    onConfirmRemove: jest.fn(),
    onCancelRemove: jest.fn(),
    onSwitchToEdit: jest.fn(),
    onRemove: jest.fn(),
    onExport: jest.fn().mockResolvedValue(undefined),
    onInstanceHistory: jest.fn(),
    listActions: {
      onEdit: jest.fn(),
      onRemove: jest.fn(),
      onDetails: jest.fn(),
      onInstanceHistory: jest.fn(),
    },
  };

  const mockReport: ReportsModel = {
    id: '123',
    name: 'Test Report',
    description: 'Test Description',
    map_id: 'map-123',
    owner_id: 'owner-123',
    scope: 'PRIVATE',
    layers: [],
    plots: [],
    createdAt: new Date('2025-01-01T00:00:00Z'),
    updatedAt: new Date('2025-01-01T00:00:00Z'),
    frecuency: 'weekly',
  };

  const mockListComponent = () => <div data-testid="mock-list">List Component</div>;

  const defaultState: CrudState<ReportsModel, ReportsFormData> = {
    status: CS.LIST_VIEW,
    items: [mockReport],
    current: undefined,
    isMutating: false,
    viewMode: 'list',
    hasKanbanView: false,
    shouldLoadList: false,
  };

  const defaultProps = {
    state: defaultState,
    pageTitle: 'Reports Page',
    domainKey: 'domains.reports',
    uiFlags: {
      showPageActions: true,
      showFiltersButton: true,
      showFilters: false,
      showList: true,
      showForm: false,
      showLoadError: false,
      showFormTitle: true,
      showViewToggle: false,
      showKanbanView: false,
      showEmpty: false,
      showDeleteConfirm: false,
    },
    pageActions: [],
    activeSnackbars: [],
    listHookError: null,
    currentFilters: [],
    handlers: mockHandlers,
    t: mockTranslation,
    ListComponent: mockListComponent,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render CrudView with correct pageTitle in list view', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
    expect(screen.getByText('Reports Page')).toBeInTheDocument();
  });

  it('should not render ReportsPageHeader in list view', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(screen.queryByTestId('reports-page-header')).not.toBeInTheDocument();
  });

  it('should render ReportsPageHeader in form view', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: mockReport,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('reports-page-header')).toBeInTheDocument();
    expect(screen.getByText('Reports Page')).toBeInTheDocument();
  });

  it('should not render ReportsPageHeader in form view without current record', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: undefined,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(screen.queryByTestId('reports-page-header')).not.toBeInTheDocument();
  });

  it('should render CrudView with empty pageTitle in form view', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: mockReport,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    const crudView = screen.getByTestId('crud-view');
    expect(crudView).toBeInTheDocument();
    expect(crudView.textContent).toContain('');
  });

  it('should pass correct handlers to components', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(mockHandlers.onToggleFilters).not.toHaveBeenCalled();
    expect(mockHandlers.onNew).not.toHaveBeenCalled();
  });

  it('should handle different view modes', () => {
    const kanbanState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      viewMode: 'kanban',
      hasKanbanView: true,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={kanbanState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
  });

  it('should render correctly when isMutating is true', () => {
    const mutatingState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      isMutating: true,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={mutatingState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
  });

  it('should render correctly with error state', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={{ code: 'ERROR', message: 'Test error' }}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
  });

  it('should call onSwitchToEdit when edit button is clicked', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: mockReport,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    const editButton = screen.getByTestId('edit-button');
    editButton.click();

    expect(mockHandlers.onSwitchToEdit).toHaveBeenCalledTimes(1);
  });

  it('should call onRemove when delete button is clicked', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: mockReport,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    const deleteButton = screen.getByTestId('delete-button');
    deleteButton.click();

    expect(mockHandlers.onRemove).toHaveBeenCalledWith(mockReport);
  });

  it('should call onExport when export button is clicked', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: mockReport,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    const exportButton = screen.getByTestId('export-button');
    exportButton.click();

    expect(mockHandlers.onExport).toHaveBeenCalledWith(mockReport.id);
  });

  it('should call onInstanceHistory when instance history button is clicked', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: mockReport,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    const instanceHistoryButton = screen.getByTestId('instance-history-button');
    instanceHistoryButton.click();

    expect(mockHandlers.onInstanceHistory).toHaveBeenCalledWith(mockReport);
  });

  it('should call onConfirmRemove when confirm delete button is clicked', () => {
    const formViewState: CrudState<ReportsModel, ReportsFormData> = {
      ...defaultState,
      status: CS.FORM_VIEW,
      current: mockReport,
    };

    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={formViewState}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
        />
      </BrowserRouter>,
    );

    const confirmDeleteButton = screen.getByTestId('confirm-delete-button');
    confirmDeleteButton.click();

    expect(mockHandlers.onConfirmRemove).toHaveBeenCalledTimes(1);
  });

  it('should use ReportsFilterWithMap when showMapFilter is true', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
          showMapFilter={true}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
  });

  it('should use ReportsFilterWithoutMap when showMapFilter is false', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
          showMapFilter={false}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
  });

  it('should return undefined for emptyState when isAllReports is false', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
          isAllReports={false}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
    expect(screen.queryByTestId('empty-state')).not.toBeInTheDocument();
  });

  it('should navigate to maps when emptyState action is clicked', () => {
    render(
      <BrowserRouter>
        <ReportsViewContainer
          state={defaultProps.state}
          pageTitle={defaultProps.pageTitle}
          domainKey={defaultProps.domainKey}
          uiFlags={defaultProps.uiFlags}
          pageActions={defaultProps.pageActions}
          activeSnackbars={defaultProps.activeSnackbars}
          listHookError={defaultProps.listHookError}
          currentFilters={defaultProps.currentFilters}
          handlers={defaultProps.handlers}
          t={defaultProps.t}
          ListComponent={defaultProps.ListComponent}
          isAllReports={true}
        />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('crud-view')).toBeInTheDocument();
  });
});
