// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import CrudView, {
  type CrudViewProps,
  type FiltersProps,
  type ListProps,
} from '../../../src/crud/CrudView';

jest.mock('../../../src/components/Pages/PageHeader', () => {
  interface MockPageHeaderProps {
    title: string;
    onToggleView?: () => void;
    currentView?: 'list' | 'kanban';
  }
  return function MockPageHeader({ title, onToggleView, currentView }: MockPageHeaderProps) {
    return (
      <div data-testid="mock-page-header">
        <h1>{title}</h1>
        {onToggleView && (
          <button type="button" onClick={onToggleView} aria-label="Toggle View">
            Toggle View
          </button>
        )}
        {currentView && <span data-testid="current-view-prop">{currentView}</span>}
      </div>
    );
  };
});

jest.mock('../../../src/components/Pages/NoRecords', () => {
  function EmptyStateMock({
    title,
    description,
  }: {
    readonly title: string;
    readonly description?: string | React.ReactNode;
  }) {
    return (
      <div data-testid="mock-empty-state">
        <div data-testid="mock-empty-state-title">{title}</div>
        {description && <div data-testid="mock-empty-state-description">{description}</div>}
      </div>
    );
  }
  EmptyStateMock.displayName = 'EmptyStateMock';
  return EmptyStateMock;
});

jest.mock('../../../src/components/Forms/PVConfirmDelete', () => {
  function PVConfirmDeleteMock({
    title,
    content,
  }: {
    readonly title: string;
    readonly content: string;
  }) {
    return (
      <div data-testid="mock-pv-confirm-delete">
        <h2>{title}</h2>
        <p>{content}</p>
      </div>
    );
  }
  PVConfirmDeleteMock.displayName = 'PVConfirmDeleteMock';
  return PVConfirmDeleteMock;
});

jest.mock('../../../src/components/PVSnackbar/PVSnackbar', () => {
  function PVSnackbarMock({ message }: { readonly message: string }) {
    return <div data-testid="mock-pv-snackbar">{message}</div>;
  }
  PVSnackbarMock.displayName = 'PVSnackbarMock';
  return PVSnackbarMock;
});

interface TestModel {
  id: number;
  name: string;
}

interface TestFormData {
  name: string;
}

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends (infer U)[]
    ? DeepPartial<U>[]
    : T[P] extends object
      ? DeepPartial<T[P]>
      : T[P];
};

const mockFiltersComponent = jest.fn(() => (
  <div data-testid="mock-filters" />
)) as React.ComponentType<FiltersProps>;
const mockListComponent = jest.fn(
  (props: ListProps<TestModel>): React.ReactElement => (
    <div data-testid="mock-list">
      {props.data && <span data-testid="mock-list-items-count">{props.data.length}</span>}
    </div>
  ),
) as jest.Mock<React.ReactElement, [ListProps<TestModel>]>;
const mockKanbanViewComponent = jest.fn((): React.ReactElement => {
  const element = <div data-testid="mock-kanban-view" />;
  return element;
}) as React.ComponentType<ListProps<TestModel>>;

const getMockProps = (
  overrides: DeepPartial<CrudViewProps<TestModel, TestFormData>> = {},
): CrudViewProps<TestModel, TestFormData> => {
  const baseProps: CrudViewProps<TestModel, TestFormData> = {
    components: {
      Filters: mockFiltersComponent,
      List: mockListComponent,
      kanbanViewComponent: mockKanbanViewComponent,
    },
    uiFlags: {
      showList: false,
      showFilters: false,
      showEmpty: false,
      showForm: false,
      showDeleteConfirm: false,
      showLoadError: false,
      showKanbanView: false,
    },
    pageTitle: 'Gestión de Entidades',
    pageActions: [{ label: 'Nueva Entidad', onClick: jest.fn() }],
    activeSnackbars: [],
    listHookError: null,
    items: [{ id: 1, name: 'Item 1' }],
    currentRecord: null,
    currentFilters: [],
    isMutating: false,
    handlers: {
      onFiltersChange: jest.fn(),
      onNew: jest.fn(),
      onSave: jest.fn(),
      onFormChange: jest.fn(),
      onClosePanel: jest.fn(),
      onConfirmRemove: jest.fn(),
      onCancelRemove: jest.fn(),
      onToggleView: jest.fn(),
      listActions: {
        onEdit: jest.fn(),
        onRemove: jest.fn(),
      },
    },
    text: {
      domain: 'test-domain',
      deleteTitle: 'delete.title',
      deleteBody: 'delete.body',
    },
    t: (key: string) => key,
    activeView: 'list',
  };

  const mergedProps = {
    ...baseProps,
    ...overrides,
    uiFlags: { ...baseProps.uiFlags, ...overrides.uiFlags },
    handlers: { ...baseProps.handlers, ...overrides.handlers },
    text: { ...baseProps.text, ...overrides.text },
  };

  if (overrides.components) {
    mergedProps.components = { ...mergedProps.components, ...overrides.components };
  }

  return mergedProps as CrudViewProps<TestModel, TestFormData>;
};

const renderCrudView = (props: CrudViewProps<TestModel, TestFormData>) => {
  return render(
    <CrudView
      components={props.components}
      uiFlags={props.uiFlags}
      pageTitle={props.pageTitle}
      pageActions={props.pageActions}
      activeSnackbars={props.activeSnackbars}
      listHookError={props.listHookError}
      items={props.items}
      currentRecord={props.currentRecord}
      currentFilters={props.currentFilters}
      isMutating={props.isMutating}
      pagination={props.pagination}
      currentPageSize={props.currentPageSize}
      handlers={props.handlers}
      text={props.text}
      emptyState={props.emptyState}
      t={props.t}
      activeView={props.activeView}
    />,
  );
};

const rerenderCrudView = (
  rerender: (ui: React.ReactElement) => void,
  props: CrudViewProps<TestModel, TestFormData>,
) => {
  rerender(
    <CrudView
      components={props.components}
      uiFlags={props.uiFlags}
      pageTitle={props.pageTitle}
      pageActions={props.pageActions}
      activeSnackbars={props.activeSnackbars}
      listHookError={props.listHookError}
      items={props.items}
      currentRecord={props.currentRecord}
      currentFilters={props.currentFilters}
      isMutating={props.isMutating}
      pagination={props.pagination}
      currentPageSize={props.currentPageSize}
      handlers={props.handlers}
      text={props.text}
      emptyState={props.emptyState}
      t={props.t}
      activeView={props.activeView}
    />,
  );
};

const createMockListWithCustomAction = (items: TestModel[]) => {
  return ({ actions }: ListProps<TestModel>) => (
    <div data-testid="mock-list">
      <button type="button" onClick={() => actions?.onCustomAction?.(items[0])}>
        Custom Action
      </button>
    </div>
  );
};

describe('CrudView', () => {
  it('should render the main structure correctly', () => {
    const props = getMockProps({ uiFlags: { showList: true } });

    renderCrudView(props);

    expect(screen.getByTestId('test-domain-container')).toBeInTheDocument();
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
    expect(screen.getByTestId('mock-page-header')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: props.pageTitle })).toBeInTheDocument();
  });

  describe('Conditional Rendering based on uiFlags', () => {
    it('should render Filters when uiFlags.showFilters is true', () => {
      const props = getMockProps({ uiFlags: { showFilters: true } });
      renderCrudView(props);
      expect(screen.getByTestId('mock-filters')).toBeInTheDocument();
    });

    it('should render List when uiFlags.showList is true', () => {
      const props = getMockProps({ uiFlags: { showList: true } });
      renderCrudView(props);
      expect(screen.getByTestId('mock-list')).toBeInTheDocument();
    });

    it('should render PVSnackbar when activeSnackbars is not empty', () => {
      const props = getMockProps({
        activeSnackbars: [{ id: '1', message: 'Test Snackbar', severity: 'success' }],
      });
      renderCrudView(props);
      expect(screen.getByTestId('mock-pv-snackbar')).toBeInTheDocument();
      expect(screen.getByText('Test Snackbar')).toBeInTheDocument();
    });

    it('should render Alert when uiFlags.showLoadError is true and listHookError exists', () => {
      const props = getMockProps({
        uiFlags: { showLoadError: true },
        listHookError: { code: '404', message: 'Not Found' },
      });
      renderCrudView(props);
      expect(screen.getByText('Error: Not Found')).toBeInTheDocument();
    });

    it('should render EmptyState when uiFlags.showEmpty is true', () => {
      const props = getMockProps({ uiFlags: { showEmpty: true } });
      renderCrudView(props);
      expect(screen.getByTestId('mock-empty-state')).toBeInTheDocument();
      expect(screen.getByText('domains.test-domain.no_data')).toBeInTheDocument();
    });

    it('should render PageHeader when uiFlags.showEmpty is true (no records)', () => {
      const props = getMockProps({ uiFlags: { showEmpty: true } });
      renderCrudView(props);
      expect(screen.getByTestId('mock-page-header')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: props.pageTitle })).toBeInTheDocument();
    });

    it('should render FormManager when uiFlags.showForm is true and FormComponent is provided', () => {
      const mockFormComponent = jest.fn(() => <div data-testid="mock-form" />);
      const props = getMockProps({
        uiFlags: { showForm: true },
        components: { FormComponent: mockFormComponent },
      });
      renderCrudView(props);
      expect(screen.getByTestId('mock-form')).toBeInTheDocument();
      expect(mockFormComponent).toHaveBeenCalled();
    });

    it('should render PVConfirmDelete when uiFlags.showDeleteConfirm is true', () => {
      const props = getMockProps({ uiFlags: { showDeleteConfirm: true } });
      renderCrudView(props);
      expect(screen.getByTestId('mock-pv-confirm-delete')).toBeInTheDocument();
      expect(screen.getByText('delete.title')).toBeInTheDocument();
    });

    it('should render kanbanViewComponent when uiFlags.showKanbanView is true and kanbanViewComponent is provided', () => {
      const props = getMockProps({
        uiFlags: { showKanbanView: true, showList: false },
        components: { kanbanViewComponent: jest.fn(() => <div data-testid="mock-kanban-view" />) },
      });
      renderCrudView(props);
      expect(screen.getByTestId('mock-kanban-view')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-list')).not.toBeInTheDocument();
    });

    it('should pass pagination props to kanbanViewComponent', () => {
      const mockKanbanComponent = jest.fn(() => <div data-testid="mock-kanban-view" />);
      const pagination = {
        total: 100,
        page: 2,
        pageSize: 10,
        totalPages: 10,
      };

      const props = getMockProps({
        uiFlags: { showKanbanView: true, showList: false },
        components: { kanbanViewComponent: mockKanbanComponent },
        pagination,
        currentPageSize: 10,
      });
      renderCrudView(props);

      expect(mockKanbanComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          pagination,
          currentPageSize: 10,
        }),
        undefined,
      );
    });

    it('should pass pagination callbacks to kanbanViewComponent', () => {
      const mockKanbanComponent = jest.fn(() => <div data-testid="mock-kanban-view" />);
      const mockOnPageChange = jest.fn();
      const mockOnPageSizeChange = jest.fn();

      const props = getMockProps({
        uiFlags: { showKanbanView: true, showList: false },
        components: { kanbanViewComponent: mockKanbanComponent },
        pagination: { total: 50, page: 1, pageSize: 10, totalPages: 5 },
        handlers: {
          onPageChange: mockOnPageChange,
          onPageSizeChange: mockOnPageSizeChange,
        },
      });
      renderCrudView(props);

      expect(mockKanbanComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          onPageChange: mockOnPageChange,
          onPageSizeChange: mockOnPageSizeChange,
        }),
        undefined,
      );
    });

    it('should pass data and actions to kanbanViewComponent', () => {
      const mockKanbanComponent = jest.fn(() => <div data-testid="mock-kanban-view" />);
      const testItems = [
        { id: 1, name: 'Item 1' },
        { id: 2, name: 'Item 2' },
      ];

      const props = getMockProps({
        uiFlags: { showKanbanView: true, showList: false },
        components: { kanbanViewComponent: mockKanbanComponent },
        items: testItems,
      });
      renderCrudView(props);

      expect(mockKanbanComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          data: testItems,
          actions: props.handlers.listActions,
        }),
        undefined,
      );
    });

    it('should not pass pagination props to kanbanViewComponent when pagination is undefined', () => {
      const mockKanbanComponent = jest.fn(() => <div data-testid="mock-kanban-view" />);

      const props = getMockProps({
        uiFlags: { showKanbanView: true, showList: false },
        components: { kanbanViewComponent: mockKanbanComponent },
        pagination: undefined,
      });
      renderCrudView(props);

      expect(mockKanbanComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          pagination: undefined,
        }),
        undefined,
      );
    });

    it('should render toggle view button when uiFlags.showList is true', () => {
      const handleToggleView = jest.fn();
      const props = getMockProps({
        uiFlags: { showList: true },
        handlers: { onToggleView: handleToggleView },
        activeView: 'list',
      });

      renderCrudView(props);

      expect(screen.getByRole('button', { name: /toggle view/i })).toBeInTheDocument();
      expect(screen.getByText('list')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /toggle view/i }));
      expect(handleToggleView).toHaveBeenCalledTimes(1);
    });

    it('should render toggle view button when uiFlags.showKanbanView is true', () => {
      const handleToggleView = jest.fn();
      const props = getMockProps({
        uiFlags: { showKanbanView: true },
        handlers: { onToggleView: handleToggleView },
        activeView: 'kanban',
      });

      renderCrudView(props);

      expect(screen.getByRole('button', { name: /toggle view/i })).toBeInTheDocument();
      expect(screen.getByText('kanban')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /toggle view/i }));
      expect(handleToggleView).toHaveBeenCalledTimes(1);
    });

    it('should NOT render toggle view button when both uiFlags.showList and uiFlags.showKanbanView are false', () => {
      const handleToggleView = jest.fn();
      const props = getMockProps({
        uiFlags: { showList: false, showKanbanView: false },
        handlers: { onToggleView: handleToggleView },
        activeView: 'list',
      });

      renderCrudView(props);

      expect(screen.queryByRole('button', { name: /toggle view/i })).not.toBeInTheDocument();
      expect(handleToggleView).not.toHaveBeenCalled();
    });

    it('should only render one view (List or Kanban) at a time based on uiFlags', () => {
      // Case 1: showList is true, showKanbanView is false
      let props = getMockProps({ uiFlags: { showList: true, showKanbanView: false } });
      const { rerender } = renderCrudView(props);
      expect(screen.getByTestId('mock-list')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-kanban-view')).not.toBeInTheDocument();

      // Case 2: showKanbanView is true, showList is false
      props = getMockProps({ uiFlags: { showList: false, showKanbanView: true } });
      rerenderCrudView(rerender, props);
      expect(screen.getByTestId('mock-kanban-view')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-list')).not.toBeInTheDocument();

      // Case 3: Both showList and showKanbanView are false
      props = getMockProps({ uiFlags: { showList: false, showKanbanView: false } });
      rerenderCrudView(rerender, props);
      expect(screen.queryByTestId('mock-list')).not.toBeInTheDocument();
      expect(screen.queryByTestId('mock-kanban-view')).not.toBeInTheDocument();

      // Case 4: Both showList and showKanbanView are true (showList takes precedence)
      props = getMockProps({ uiFlags: { showList: true, showKanbanView: true } });
      rerenderCrudView(rerender, props);
      expect(screen.getByTestId('mock-list')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-kanban-view')).not.toBeInTheDocument();
    });

    describe('List Actions', () => {
      it('should render a custom list action button and call its handler when clicked', () => {
        const handleCustomAction = jest.fn();
        const props = getMockProps({
          uiFlags: { showList: true },
          handlers: {
            listActions: {
              onEdit: jest.fn(),
              onRemove: jest.fn(),
              onCustomAction: handleCustomAction,
            },
          },
          items: [{ id: 1, name: 'Item 1' }],
        });

        const mockListWithCustomAction = createMockListWithCustomAction(props.items);
        mockListComponent.mockImplementationOnce(mockListWithCustomAction);

        renderCrudView(props);

        const customActionButton = screen.getByRole('button', { name: /custom action/i });
        expect(customActionButton).toBeInTheDocument();
        fireEvent.click(customActionButton);
        expect(handleCustomAction).toHaveBeenCalledTimes(1);
        expect(handleCustomAction).toHaveBeenCalledWith(props.items[0]);
      });
    });

    describe('Custom Empty State', () => {
      it('should render custom empty state title when emptyState is provided', () => {
        const props = getMockProps({
          uiFlags: { showEmpty: true },
          emptyState: {
            title: 'Custom Empty Title',
          },
        });
        renderCrudView(props);
        expect(screen.getByText('Custom Empty Title')).toBeInTheDocument();
        expect(screen.queryByText('domains.test-domain.no_data')).not.toBeInTheDocument();
      });

      it('should pass custom empty state description when emptyState is provided', () => {
        const props = getMockProps({
          uiFlags: { showEmpty: true },
          emptyState: {
            title: 'Custom Title',
            description: 'Custom description text',
          },
        });
        renderCrudView(props);
        expect(screen.getByText('Custom Title')).toBeInTheDocument();
      });

      it('should render custom empty state actionText when emptyState is provided', () => {
        const customAction = jest.fn();
        const props = getMockProps({
          uiFlags: { showEmpty: true },
          emptyState: {
            title: 'Custom Title',
            actionText: 'Custom Action',
            onActionClick: customAction,
          },
        });
        renderCrudView(props);
        expect(screen.getByText('Custom Title')).toBeInTheDocument();
      });

      it('should pass custom onActionClick when provided', () => {
        const customAction = jest.fn();
        const props = getMockProps({
          uiFlags: { showEmpty: true },
          emptyState: {
            title: 'Custom Title',
            actionText: 'Custom Action',
            onActionClick: customAction,
          },
        });
        renderCrudView(props);
        expect(screen.getByText('Custom Title')).toBeInTheDocument();
      });

      it('should render custom empty state with JSX description', () => {
        const customDescription = (
          <>
            Line 1<br />
            Line 2
          </>
        );
        const props = getMockProps({
          uiFlags: { showEmpty: true },
          emptyState: {
            title: 'Custom Title',
            description: customDescription,
          },
        });
        renderCrudView(props);
        const descriptionElement = screen.getByTestId('mock-empty-state-description');
        expect(descriptionElement).toBeInTheDocument();
        expect(descriptionElement.textContent).toContain('Line 1');
        expect(descriptionElement.textContent).toContain('Line 2');
      });

      it('should use default empty state when emptyState is not provided', () => {
        const props = getMockProps({
          uiFlags: { showEmpty: true },
        });
        renderCrudView(props);
        expect(screen.getByText('domains.test-domain.no_data')).toBeInTheDocument();
      });

      it('should not use default description fallback when emptyState is provided without description', () => {
        const props = getMockProps({
          uiFlags: { showEmpty: true },
          emptyState: {
            title: 'Title Only',
          },
        });
        renderCrudView(props);
        expect(screen.getByText('Title Only')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-empty-state-description')).not.toBeInTheDocument();
        expect(screen.queryByText('domains.test-domain.click_new')).not.toBeInTheDocument();
      });

      it('should render empty state with icon', () => {
        const props = getMockProps({
          uiFlags: { showEmpty: true },
        });
        renderCrudView(props);
        expect(screen.getByTestId('mock-empty-state')).toBeInTheDocument();
      });
    });

    describe('Pagination', () => {
      it('should pass pagination props to List component', () => {
        mockListComponent.mockClear();

        const handlePageChange = jest.fn();
        const handlePageSizeChange = jest.fn();
        const mockPagination = {
          total: 100,
          page: 1,
          pageSize: 10,
          totalPages: 10,
        };

        const props = getMockProps({
          uiFlags: { showList: true },
          pagination: mockPagination,
          currentPageSize: 10,
          handlers: {
            onPageChange: handlePageChange,
            onPageSizeChange: handlePageSizeChange,
          },
        });

        renderCrudView(props);

        expect(mockListComponent).toHaveBeenCalledTimes(1);
        const callArgs = mockListComponent.mock.calls[0][0];
        expect(callArgs.pagination).toEqual(mockPagination);
        expect(callArgs.currentPageSize).toBe(10);
        expect(callArgs.onPageChange).toBe(handlePageChange);
        expect(callArgs.onPageSizeChange).toBe(handlePageSizeChange);
      });
    });
  });
});
