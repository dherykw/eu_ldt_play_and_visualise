import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import CrudView, { type CrudViewProps } from '../../../src/crud/CrudView';

jest.mock('../../../src/components/Pages/PageHeader', () => {
  function PageHeaderMock({ title }: { title: string }) {
    return (
      <div data-testid="mock-page-header">
        <h1>{title}</h1>
      </div>
    );
  }
  PageHeaderMock.displayName = 'PageHeaderMock';
  return PageHeaderMock;
});
jest.mock('../../../src/components/Pages/NoRecords', () => {
  function EmptyStateMock({ title }: { title: string }) {
    return <div data-testid="mock-empty-state">{title}</div>;
  }
  EmptyStateMock.displayName = 'EmptyStateMock';
  return EmptyStateMock;
});
jest.mock('../../../src/components/Forms/PVConfirmDelete', () => {
  function PVConfirmDeleteMock({ title, content }: { title: string; content: string }) {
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
  function PVSnackbarMock({ message }: { message: string }) {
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

const getMockProps = (
  overrides: DeepPartial<CrudViewProps<TestModel, TestFormData>> = {},
): CrudViewProps<TestModel, TestFormData> => {
  const baseProps: CrudViewProps<TestModel, TestFormData> = {
    components: {
      Filters: jest.fn(() => <div data-testid="mock-filters" />),
      List: jest.fn(() => <div data-testid="mock-list" />),
      Mutations: jest.fn(() => <div data-testid="mock-mutations" />),
    },
    uiFlags: {
      showList: false,
      showFilters: false,
      showEmpty: false,
      showForm: false,
      showDeleteConfirm: false,
      showLoadError: false,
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
      onEdit: jest.fn(),
      onRemove: jest.fn(),
      onSave: jest.fn(),
      onFormChange: jest.fn(),
      onClosePanel: jest.fn(),
      onConfirmRemove: jest.fn(),
      onCancelRemove: jest.fn(),
    },
    text: {
      domain: 'test-domain',
      deleteTitle: 'Confirmar Eliminación',
      deleteBody: '¿Está seguro de que desea eliminar este elemento?',
    },
    t: (key: string) => key,
  };

  const mergedProps = {
    ...baseProps,
    ...overrides,
    // Merge profundo explícito para objetos anidados
    components: { ...baseProps.components, ...overrides.components },
    uiFlags: { ...baseProps.uiFlags, ...overrides.uiFlags },
    handlers: { ...baseProps.handlers, ...overrides.handlers },
    text: { ...baseProps.text, ...overrides.text },
  };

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
        />,
      );
      expect(screen.getByTestId('mock-pv-confirm-delete')).toBeInTheDocument();
      expect(screen.getByText('Confirmar Eliminación')).toBeInTheDocument();
    });
  });
});
