// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import CrudView, {
  type CrudViewProps,
  type FiltersProps,
  type ListProps,
  type MutationsProps,
} from '../../../src/crud/CrudView';

// Mock PageHeader at the top level
jest.mock('../../../src/components/Pages/PageHeader', () => {
  interface MockPageHeaderProps {
    title: string;
    onToggleView?: () => void;
    currentView?: 'list' | 'kanban';
    onToggleFilters?: () => void;
  }
  return function MockPageHeader({
    title,
    onToggleView,
    currentView,
    onToggleFilters,
  }: MockPageHeaderProps) {
    return (
      <div data-testid="mock-page-header">
        <h1>{title}</h1>
        {onToggleView && (
          <button type="button" onClick={onToggleView} aria-label="Toggle View">
            Toggle View
          </button>
        )}
        {onToggleFilters && (
          <button type="button" onClick={onToggleFilters} aria-label="Toggle Filters">
            Toggle Filters
          </button>
        )}
        {currentView && <span data-testid="current-view-prop">{currentView}</span>}
      </div>
    );
  };
});

jest.mock('../../../src/components/Pages/NoRecords', () => {
  function EmptyStateMock({ title }: { readonly title: string }) {
    return <div data-testid="mock-empty-state">{title}</div>;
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
const mockMutationsComponent = jest.fn((): React.ReactElement => {
  const element = <div data-testid="mock-mutations" />;
  return element;
}) as React.ComponentType<MutationsProps<TestModel, TestFormData>>;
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
      Mutations: mockMutationsComponent,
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
      onToggleFilters: jest.fn(),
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

describe('CrudView', () => {
  it('should render the main structure correctly', () => {
    const props = getMockProps();

    render(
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
        handlers={props.handlers}
        text={props.text}
        t={props.t}
        activeView={props.activeView}
      />,
    );

    expect(screen.getByTestId('test-domain-container')).toBeInTheDocument();
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
    expect(screen.getByTestId('mock-page-header')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: props.pageTitle })).toBeInTheDocument();
  });

  describe('Conditional Rendering based on uiFlags', () => {
    it('should render Filters when uiFlags.showFilters is true', () => {
      const props = getMockProps({ uiFlags: { showFilters: true } });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-filters')).toBeInTheDocument();
    });

    it('should render List when uiFlags.showList is true', () => {
      const props = getMockProps({ uiFlags: { showList: true } });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-list')).toBeInTheDocument();
    });

    it('should render PVSnackbar when activeSnackbars is not empty', () => {
      const props = getMockProps({
        activeSnackbars: [{ id: '1', message: 'Test Snackbar', severity: 'success' }],
      });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-pv-snackbar')).toBeInTheDocument();
      expect(screen.getByText('Test Snackbar')).toBeInTheDocument();
    });

    it('should render Alert when uiFlags.showLoadError is true and listHookError exists', () => {
      const props = getMockProps({
        uiFlags: { showLoadError: true },
        listHookError: { code: '404', message: 'Not Found' },
      });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByText('Error: 404 - Not Found')).toBeInTheDocument();
    });

    it('should render EmptyState when uiFlags.showEmpty is true', () => {
      const props = getMockProps({ uiFlags: { showEmpty: true } });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-empty-state')).toBeInTheDocument();
      expect(screen.getByText('domains.test-domain.no_data')).toBeInTheDocument();
    });

    it('should render Mutations when uiFlags.showForm is true', () => {
      const props = getMockProps({ uiFlags: { showForm: true } });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-mutations')).toBeInTheDocument();
    });

    it('should render PVConfirmDelete when uiFlags.showDeleteConfirm is true', () => {
      const props = getMockProps({ uiFlags: { showDeleteConfirm: true } });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-pv-confirm-delete')).toBeInTheDocument();
      expect(screen.getByText('delete.title')).toBeInTheDocument();
    });

    it('should render kanbanViewComponent when uiFlags.showKanbanView is true and kanbanViewComponent is provided', () => {
      const props = getMockProps({
        uiFlags: { showKanbanView: true, showList: false },
        components: { kanbanViewComponent: jest.fn(() => <div data-testid="mock-kanban-view" />) },
      });
      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-kanban-view')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-list')).not.toBeInTheDocument();
    });

    it('should render toggle view button when uiFlags.showList is true', () => {
      const handleToggleView = jest.fn();
      const props = getMockProps({
        uiFlags: { showList: true },
        handlers: { onToggleView: handleToggleView },
        activeView: 'list',
      });

      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );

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

      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );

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

      render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );

      expect(screen.queryByRole('button', { name: /toggle view/i })).not.toBeInTheDocument();
      expect(handleToggleView).not.toHaveBeenCalled();
    });

    it('should only render one view (List or Kanban) at a time based on uiFlags', () => {
      // Case 1: showList is true, showKanbanView is false
      let props = getMockProps({ uiFlags: { showList: true, showKanbanView: false } });
      const { rerender } = render(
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-list')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-kanban-view')).not.toBeInTheDocument();

      // Case 2: showKanbanView is true, showList is false
      props = getMockProps({ uiFlags: { showList: false, showKanbanView: true } });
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-kanban-view')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-list')).not.toBeInTheDocument();

      // Case 3: Both showList and showKanbanView are false
      props = getMockProps({ uiFlags: { showList: false, showKanbanView: false } });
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.queryByTestId('mock-list')).not.toBeInTheDocument();
      expect(screen.queryByTestId('mock-kanban-view')).not.toBeInTheDocument();

      // Case 4: Both showList and showKanbanView are true (showList takes precedence)
      props = getMockProps({ uiFlags: { showList: true, showKanbanView: true } });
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
          handlers={props.handlers}
          text={props.text}
          t={props.t}
          activeView={props.activeView}
        />,
      );
      expect(screen.getByTestId('mock-list')).toBeInTheDocument();
      expect(screen.queryByTestId('mock-kanban-view')).not.toBeInTheDocument();
    });

    describe('Filter Toggle Button', () => {
      it('should render the filter toggle button when components.Filters is provided and onToggleFilters handler exists', () => {
        const handleToggleFilters = jest.fn();
        const props = getMockProps({
          components: { Filters: mockFiltersComponent },
          handlers: { onToggleFilters: handleToggleFilters },
        });

        render(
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
            handlers={props.handlers}
            text={props.text}
            t={props.t}
            activeView={props.activeView}
          />,
        );

        const toggleButton = screen.getByRole('button', { name: /toggle filters/i });
        expect(toggleButton).toBeInTheDocument();
        fireEvent.click(toggleButton);
        expect(handleToggleFilters).toHaveBeenCalledTimes(1);
      });

      it('should NOT render the filter toggle button when onToggleFilters handler is NOT provided', () => {
        const props = getMockProps({
          components: { Filters: mockFiltersComponent },
          handlers: { onToggleFilters: undefined }, // onToggleFilters handler is not provided
        });

        render(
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
            handlers={props.handlers}
            text={props.text}
            t={props.t}
            activeView={props.activeView}
          />,
        );

        expect(screen.queryByRole('button', { name: /toggle filters/i })).not.toBeInTheDocument();
      });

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

        // Mock the List component to render a button for the custom action
        mockListComponent.mockImplementationOnce(({ actions }: ListProps<TestModel>) => (
          <div data-testid="mock-list">
            <button type="button" onClick={() => actions?.onCustomAction?.(props.items[0])}>
              Custom Action
            </button>
          </div>
        ));

        render(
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
            handlers={props.handlers}
            text={props.text}
            t={props.t}
            activeView={props.activeView}
          />,
        );

        const customActionButton = screen.getByRole('button', { name: /custom action/i });
        expect(customActionButton).toBeInTheDocument();
        fireEvent.click(customActionButton);
        expect(handleCustomAction).toHaveBeenCalledTimes(1);
        expect(handleCustomAction).toHaveBeenCalledWith(props.items[0]);
      });
    });
  });
});
