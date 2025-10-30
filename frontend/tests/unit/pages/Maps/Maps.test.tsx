// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BREADCRUMBS } from '../../../../src/config/routes.const';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import { ReadOnlyProvider, useReadOnly } from '../../../../src/context/ReadOnlyContext';
import { CRUD_STATE as CS, getInitialState } from '../../../../src/crud/crudReducer';
import useList from '../../../../src/hooks/useList';
import useMutate from '../../../../src/hooks/useMutate';
import { MapsModel } from '../../../../src/models/maps.model';
import Maps from '../../../../src/pages/Maps/Maps';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/components/KanbanView/MapGrid', () => ({
  __esModule: true,
  default: function MockMapGrid() {
    return <div data-testid="mock-map-grid" />;
  },
}));

jest.mock('../../../../src/pages/Maps/MapsMutations', () => ({
  __esModule: true,
  default: function MockMapsMutations({ onClose }: { onClose: () => void }) {
    return (
      <div data-testid="mock-maps-mutations">
        <button type="button" onClick={onClose} aria-label="close-mutation-panel">
          Close
        </button>
      </div>
    );
  },
}));

jest.mock('../../../../src/pages/Maps/MapsList', () => ({
  __esModule: true,
  default: function MockMapsList({
    items,
    handlers,
  }: {
    items: MapsModel[];
    handlers: { onEdit: (item: MapsModel) => void; onRemove: (item: MapsModel) => void };
  }) {
    return (
      <div data-testid="mock-maps-list">
        {items.map((item) => (
          <div key={item.id} data-testid={`map-item-${item.id}`}>
            <span>{item.name}</span>
            <button type="button" aria-label="more" onClick={() => handlers.onEdit(item)}>
              More
            </button>
            <button type="button" aria-label="remove" onClick={() => handlers.onRemove(item)}>
              Remove
            </button>
          </div>
        ))}
      </div>
    );
  },
}));

const MAPS_HOME_TITLE = 'domains.maps.home';
const MAPS_CREATE_TITLE = 'domains.maps.create';

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/hooks/useMutate');
jest.mock('../../../../src/components/PVSnackbar/PVSnackbar', () => ({
  __esModule: true,
  default: function MockPVSnackbar({ message }: { message: string }) {
    return <div>{message}</div>;
  },
}));

jest.mock('../../../../src/crud/crudReducer', () => {
  const originalModule = jest.requireActual('../../../../src/crud/crudReducer');
  return {
    ...originalModule,
    getInitialState: jest.fn(),
  };
});

const mockSetBreadcrumbs = jest.fn();

jest.mock('../../../../src/context/BreadcrumbContext', () => {
  const actual = jest.requireActual('../../../../src/context/BreadcrumbContext');
  return {
    ...actual,
    useBreadcrumb: () => ({
      setBreadcrumbs: mockSetBreadcrumbs,
    }),
  };
});

let mockIsReadOnly = false;
const mockSetIsReadOnly = jest.fn();

jest.mock('../../../../src/context/ReadOnlyContext', () => ({
  useReadOnly: jest.fn(),
  ReadOnlyProvider: ({ children }: { readonly children: React.ReactNode }) => <div>{children}</div>,
}));

describe('Maps component', () => {
  beforeEach(() => {
    mockSetBreadcrumbs.mockClear();
    jest.spyOn(Date, 'now').mockReturnValue(1678886400000);
    mockIsReadOnly = false;
    (useReadOnly as jest.Mock).mockImplementation(() => ({
      isReadOnly: mockIsReadOnly,
      setIsReadOnly: mockSetIsReadOnly,
    }));

    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: null,
    });
    (getInitialState as jest.Mock).mockImplementation((initialStatus) => ({
      status: initialStatus,
      items: [],
      listError: null,
      opError: null,
      isLoadingList: initialStatus === CS.LOADING,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    }));
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  function renderWithContext(component: React.ReactElement) {
    return render(
      <MemoryRouter>
        <BreadcrumbProvider>
          <ReadOnlyProvider>
            <ApiServiceContext.Provider value={mockApiService}>
              {component}
            </ApiServiceContext.Provider>
          </ReadOnlyProvider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );
  }

  it('should render without crashing', () => {
    renderWithContext(<Maps />);
    expect(screen.getByText(BREADCRUMBS.MAPS.label)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    const createButtons = screen.getAllByRole('button', { name: MAPS_CREATE_TITLE });
    expect(createButtons.length).toStrictEqual(2);
    createButtons.forEach((button) => {
      expect(button).toBeEnabled();
    });
  });

  it('should call setBreadcrumbs with the correct crumbs on mount', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: true,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LOADING,
      items: [],
      isLoadingList: true,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);
    expect(mockSetBreadcrumbs).toHaveBeenCalledTimes(1);
    expect(mockSetBreadcrumbs).toHaveBeenCalledWith([BREADCRUMBS.MAPS]);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).toBeDisabled();
  });

  it('should render EMPTY_VIEW state', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.EMPTY_VIEW,
      items: [],
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });

    renderWithContext(<Maps />);

    expect(screen.getByText('domains.maps.no_data')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    const createButtons = screen.getAllByRole('button', { name: MAPS_CREATE_TITLE });
    expect(createButtons.length).toStrictEqual(2);
    createButtons.forEach((button) => {
      expect(button).toBeEnabled();
    });
  });

  it('should toggle filters when the filter button is clicked', async () => {
    (useList as jest.Mock).mockReturnValue({
      data: [
        {
          id: '1',
          name: 'Test Map',
          scope: 'PRIVATE',
          style_url: 'positron',
          description: '',
          map_image: '',
          layers: [],
          plots: [],
        },
      ],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [
        {
          id: '1',
          name: 'Test Map',
          scope: 'PRIVATE',
          style_url: 'positron',
          description: '',
          map_image: '',
          layers: [],
          plots: [],
        },
      ],
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });

    renderWithContext(<Maps />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
    fireEvent.click(filterButton);
    expect(screen.queryByTestId('filters-container')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).not.toBeDisabled();
  });

  it('should render the filter section when showFilters is true', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Map' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [{ id: '1', name: 'Test Map' }],
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });

    renderWithContext(<Maps />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).not.toBeDisabled();
  });

  it('should not render the filter section when showFilters is false', () => {
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [{ id: '1', name: 'Test Map' }],
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);
    expect(screen.queryByText('maps.filters.title')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
  });

  it('should render an article with the class main-page-article', () => {
    renderWithContext(<Maps />);
    const article = screen.getByTestId('main-page-article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveClass('main-page-article');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
  });

  it('should render a list of maps when maps is not empty', () => {
    const testData: MapsModel[] = [
      {
        id: '3fbb1b78-e205-419f-8f23-32c8f1ec47f3',
        name: 'Map 1',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: '',
        map_image: '',
        layers: [],
        plots: [],
        municipalities: [],
      },
      {
        id: '519942b2-2acd-44b3-bc3d-8639a1b48e0a',
        name: 'Map 2',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: '',
        map_image: '',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);

    expect(screen.getByTestId('mock-map-grid')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).not.toBeDisabled();
  });

  it('should render all data-testid elements', () => {
    renderWithContext(<Maps />);

    expect(screen.getByTestId('maps-container')).toBeInTheDocument();
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
  });

  it('should display the error message when useList returns an error', async () => {
    const mockError = { code: '500', message: 'domains.maps.load_error' };

    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: mockError,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LOAD_ERROR,
      items: [],
      listError: mockError,
      opError: null,
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });

    await act(async () => {
      renderWithContext(<Maps />);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.maps.load_error')).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MAPS_CREATE_TITLE })).not.toBeDisabled();
  });

  it('should render LOAD_ERROR state with correct h1', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: { code: '500', message: 'Failed to load' },
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LOAD_ERROR,
      items: [],
      listError: { code: '500', message: 'Failed to load' },
      opError: null,
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
  });

  it('should render DELETING state with correct h1', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: true,
      error: null,
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.DELETING,
      items: [],
      isLoadingList: false,
      isMutating: true,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
  });

  it('should render SAVING_EDIT state', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: true,
      error: null,
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.SAVING_EDIT,
      items: [
        {
          id: 'test-saving-edit-id',
          name: 'Saving Edit Map',
          scope: 'PRIVATE',
          style_url: 'positron',
          description: '',
          map_image: '',
          layers: [],
          plots: [],
        },
      ],
      isLoadingList: false,
      isMutating: true,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);
    expect(
      screen.queryByRole('heading', { level: 1, name: MAPS_HOME_TITLE }),
    ).not.toBeInTheDocument();
  });

  it('should handle new map creation', async () => {
    renderWithContext(<Maps />);

    const createButton = screen.getByTestId('no-records-action');
    fireEvent.click(createButton);

    expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('should render DELETE_ERROR state with correct h1', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: { code: '500', message: 'Failed to delete' },
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.DEL_ERROR,
      items: [],
      opError: { code: '500', message: 'Failed to delete' },
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
  });

  describe('pageTitle logic', () => {
    it('should display default title when status is not form-related', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LIST_VIEW,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      mockIsReadOnly = false;
      renderWithContext(<Maps />);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    });

    it('should display "Create Map" title when status is CS.FORM_NEW', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_NEW,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      mockIsReadOnly = false;
      renderWithContext(<Maps />);
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    });

    it('should display "Create Map" title when status is CS.NEW_ERROR', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.NEW_ERROR,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      mockIsReadOnly = false;
      renderWithContext(<Maps />);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_CREATE_TITLE);
    });

    it('should show mutation panel when status is CS.FORM_EDIT and not read-only', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_EDIT,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      mockIsReadOnly = false;
      renderWithContext(<Maps />);
      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    });

    it('should show page header with edit title when status is CS.EDIT_ERROR and not read-only', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.EDIT_ERROR,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      mockIsReadOnly = false;
      (useReadOnly as jest.Mock).mockImplementation(() => ({
        isReadOnly: mockIsReadOnly,
        setIsReadOnly: mockSetIsReadOnly,
      }));
      renderWithContext(<Maps />);
      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('domains.maps.edit');
    });

    it('should show mutation panel when status is CS.FORM_EDIT and is read-only', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_EDIT,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      mockIsReadOnly = true;
      (useReadOnly as jest.Mock).mockImplementation(() => ({
        isReadOnly: mockIsReadOnly,
        setIsReadOnly: mockSetIsReadOnly,
      }));
      renderWithContext(<Maps />);
      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    });

    it('should show page header with view title when status is CS.EDIT_ERROR and is read-only', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.EDIT_ERROR,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      mockIsReadOnly = true;
      (useReadOnly as jest.Mock).mockImplementation(() => ({
        isReadOnly: mockIsReadOnly,
        setIsReadOnly: mockSetIsReadOnly,
      }));
      renderWithContext(<Maps />);
      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('domains.maps.view');
    });
  });
});
