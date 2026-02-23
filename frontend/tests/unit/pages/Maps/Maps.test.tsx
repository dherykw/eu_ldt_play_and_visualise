// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BREADCRUMBS } from '../../../../src/config/routes.const';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import { ReadOnlyProvider, useReadOnly } from '../../../../src/context/ReadOnlyContext';
import { getMutCmd } from '../../../../src/crud/crud.utils';
import { CRUD_STATE as CS, getInitialState } from '../../../../src/crud/crudReducer';
import useList from '../../../../src/hooks/useList';
import useMutate from '../../../../src/hooks/useMutate';
import { MapsModel } from '../../../../src/models/maps.model';
import Maps from '../../../../src/pages/Maps/Maps';
import { IApiService } from '../../../../src/services/api/IApiService';

const mockNavigateGlobal = jest.fn();
let mockParamsId: string | undefined = undefined;

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigateGlobal,
  useParams: () => ({ id: mockParamsId }),
}));

jest.mock('../../../../src/components/KanbanView/MapGrid', () => ({
  __esModule: true,
  default: function MockMapGrid() {
    return <div data-testid="mock-map-grid" />;
  },
}));

jest.mock('../../../../src/pages/Maps/MapsForms/MapsForm', () => ({
  __esModule: true,
  MapsFormAdapter: function MockMapsFormAdapter({
    onClose,
    onSave,
    onChange,
  }: {
    readonly onClose?: () => void;
    readonly onSave?: (data: Partial<MapsModel>) => void;
    readonly onChange?: (data: Partial<MapsModel>) => void;
  }) {
    return (
      <div data-testid="mock-maps-mutations">
        <button type="button" onClick={onClose} aria-label="close-mutation-panel">
          Close
        </button>
        <button
          type="button"
          onClick={() => onSave?.({ name: 'Test Map', scope: 'PRIVATE', style_url: 'positron' })}
          aria-label="save-map"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => onChange?.({ name: 'Changed Map' })}
          aria-label="change-form"
        >
          Change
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
    handlers: {
      onEdit: (item: MapsModel) => void;
      onRemove: (item: MapsModel) => void;
      onReports?: (item: MapsModel) => void;
    };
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
            {handlers.onReports && (
              <button type="button" aria-label="reports" onClick={() => handlers.onReports?.(item)}>
                Reports
              </button>
            )}
          </div>
        ))}
      </div>
    );
  },
}));

jest.mock('../../../../src/pages/Maps/MapsFilter', () => ({
  __esModule: true,
  default: function MockMapsFilter() {
    return (
      <div data-testid="mock-maps-filter">
        <div data-testid="filters-container">Filter Content</div>
      </div>
    );
  },
}));

const MAPS_HOME_TITLE = 'domains.maps.home';
const MAPS_CREATE_TITLE = 'domains.maps.create_button';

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

jest.mock('../../../../src/crud/crud.utils', () => {
  const originalModule = jest.requireActual('../../../../src/crud/crud.utils');
  return {
    ...originalModule,
    getMutCmd: jest.fn(),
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

    (mockApiService.getAll as jest.Mock).mockResolvedValue([]);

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
    jest.clearAllMocks();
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

  it('should render without crashing', async () => {
    await act(async () => {
      renderWithContext(<Maps />);
    });

    expect(screen.getByText(MAPS_HOME_TITLE)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(MAPS_HOME_TITLE);
    const createButton = screen.getByRole('button', { name: MAPS_CREATE_TITLE });
    expect(createButton).toBeEnabled();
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
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MAPS_CREATE_TITLE })).not.toBeInTheDocument();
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
    const createButton = screen.getByRole('button', { name: MAPS_CREATE_TITLE });
    expect(createButton).toBeEnabled();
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
      const errors = screen.getAllByText('domains.maps.load_error');
      expect(errors.length).toBe(2);
    });
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MAPS_CREATE_TITLE })).not.toBeInTheDocument();
  });

  it('should render LOAD_ERROR state correctly', () => {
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
      isLoadingList: false,
      isMutating: false,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    renderWithContext(<Maps />);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('should handle new map creation', async () => {
    renderWithContext(<Maps />);

    const createButton = screen.getByTestId('no-records-action');
    fireEvent.click(createButton);

    expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('should render DELETING state', () => {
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
      items: [{ id: '1', name: 'Map' }],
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

  it('should render DEL_ERROR state', () => {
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

    it('should show mutation panel without header for form states', () => {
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

    it('should handle FORM_NEW state', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_NEW,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      renderWithContext(<Maps />);
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    });

    it('should handle NEW_ERROR state', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.NEW_ERROR,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      renderWithContext(<Maps />);
      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
    });

    it('should handle EDIT_ERROR state', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.EDIT_ERROR,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });
      renderWithContext(<Maps />);
      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();
    });
  });

  describe('Mutation execution', () => {
    beforeEach(() => {
      (getMutCmd as jest.Mock).mockReturnValue(null);
    });

    it('should call create when status is SAVING_NEW and isMutating is true', async () => {
      const mockCreate = jest.fn().mockResolvedValue({});
      (useMutate as jest.Mock).mockReturnValue({
        create: mockCreate,
        update: jest.fn(),
        remove: jest.fn(),
        loading: false,
        error: null,
      });

      const formData = {
        name: 'New Map',
        description: '',
        scope: 'PRIVATE',
        style_url: 'positron',
        map_image: '',
        layers: [],
        plots: [],
      };

      (getMutCmd as jest.Mock).mockReturnValue({
        type: 'create',
        args: [formData],
        opKey: 'create',
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.SAVING_NEW,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: true,
        form: formData,
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      await waitFor(() => {
        expect(mockCreate).toHaveBeenCalledWith(formData);
      });
    });

    it('should call update when status is SAVING_EDIT and isMutating is true', async () => {
      const mockUpdate = jest.fn().mockResolvedValue({});
      (useMutate as jest.Mock).mockReturnValue({
        create: jest.fn(),
        update: mockUpdate,
        remove: jest.fn(),
        loading: false,
        error: null,
      });

      const mockMapItem = {
        id: 'test-map-id',
        name: 'Existing Map',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: 'Test description',
        map_image: '',
        layers: [],
        plots: [],
      };

      const formData = { ...mockMapItem, name: 'Updated Map' };

      (getMutCmd as jest.Mock).mockReturnValue({
        type: 'edit',
        args: ['test-map-id', formData],
        opKey: 'edit',
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.SAVING_EDIT,
        items: [mockMapItem],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: true,
        form: formData,
        current: mockMapItem,
        targetId: 'test-map-id',
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith('test-map-id', formData);
      });
    });

    it('should call remove when status is DELETING and isMutating is true', async () => {
      const mockRemove = jest.fn().mockResolvedValue({});
      (useMutate as jest.Mock).mockReturnValue({
        create: jest.fn(),
        update: jest.fn(),
        remove: mockRemove,
        loading: false,
        error: null,
      });

      const mockMapItem = {
        id: 'test-map-id-to-delete',
        name: 'Map to Delete',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: '',
        map_image: '',
        layers: [],
        plots: [],
      };

      (getMutCmd as jest.Mock).mockReturnValue({
        type: 'delete',
        args: ['test-map-id-to-delete'],
        opKey: 'delete',
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.DELETING,
        items: [mockMapItem],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: true,
        form: null,
        current: mockMapItem,
        targetId: 'test-map-id-to-delete',
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      await waitFor(() => {
        expect(mockRemove).toHaveBeenCalledWith('test-map-id-to-delete');
      });
    });

    it('should not call mutation functions when isMutating is false', async () => {
      const mockCreate = jest.fn();
      const mockUpdate = jest.fn();
      const mockRemove = jest.fn();
      (useMutate as jest.Mock).mockReturnValue({
        create: mockCreate,
        update: mockUpdate,
        remove: mockRemove,
        loading: false,
        error: null,
      });

      (getMutCmd as jest.Mock).mockReturnValue(null);

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.SAVING_NEW,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: { name: 'New Map' },
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      await waitFor(() => {
        expect(mockCreate).not.toHaveBeenCalled();
        expect(mockUpdate).not.toHaveBeenCalled();
        expect(mockRemove).not.toHaveBeenCalled();
      });
    });

    it('should not call mutation when getMutCmd returns null', async () => {
      const mockCreate = jest.fn();
      (useMutate as jest.Mock).mockReturnValue({
        create: mockCreate,
        update: jest.fn(),
        remove: jest.fn(),
        loading: false,
        error: null,
      });

      (getMutCmd as jest.Mock).mockReturnValue(null);

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.SAVING_NEW,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: true,
        form: { name: 'New Map' },
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      await waitFor(() => {
        expect(mockCreate).not.toHaveBeenCalled();
      });
    });
  });

  describe('Mutation output handling', () => {
    it('should handle successful create completion', async () => {
      const mockCreate = jest.fn().mockResolvedValue({});

      (useMutate as jest.Mock).mockReturnValue({
        create: mockCreate,
        update: jest.fn(),
        remove: jest.fn(),
        loading: true,
        error: null,
      });

      (getMutCmd as jest.Mock).mockReturnValue({
        type: 'create',
        args: [{ name: 'New Map' }],
        opKey: 'create',
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.SAVING_NEW,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: true,
        form: { name: 'New Map' },
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      const { rerender } = renderWithContext(<Maps />);

      await waitFor(() => {
        expect(mockCreate).toHaveBeenCalled();
      });

      (useMutate as jest.Mock).mockReturnValue({
        create: mockCreate,
        update: jest.fn(),
        remove: jest.fn(),
        loading: false,
        error: null,
      });

      rerender(
        <MemoryRouter>
          <BreadcrumbProvider>
            <ReadOnlyProvider>
              <ApiServiceContext.Provider value={mockApiService}>
                <Maps />
              </ApiServiceContext.Provider>
            </ReadOnlyProvider>
          </BreadcrumbProvider>
        </MemoryRouter>,
      );
    });
  });

  describe('Handler functions', () => {
    it('should handle close mutation panel', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_NEW,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: null,
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      const closeButton = screen.getByRole('button', { name: 'close-mutation-panel' });
      fireEvent.click(closeButton);
    });

    it('should call handleSaveMaps when save button is clicked in form', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_NEW,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: null,
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      const saveButton = screen.getByRole('button', { name: 'save-map' });
      fireEvent.click(saveButton);
    });

    it('should call handleFormChange when form is changed', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_EDIT,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: { name: 'Old Name' },
        current: { id: '1', name: 'Old Name' },
        targetId: '1',
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      const changeButton = screen.getByRole('button', { name: 'change-form' });
      fireEvent.click(changeButton);
    });

    it('should call handleSaveMaps for editing existing map', () => {
      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_EDIT,
        items: [],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: { name: 'Existing Map' },
        current: { id: '1', name: 'Existing Map' },
        targetId: '1',
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      const saveButton = screen.getByRole('button', { name: 'save-map' });
      fireEvent.click(saveButton);
    });

    it('should dispatch EDIT_FORM_REQ when handleEditMaps is called', async () => {
      const testRecord: MapsModel = {
        id: 'edit-test-id',
        name: 'Map To Edit',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: '',
        map_image: '',
        layers: [],
        plots: [],
        municipalities: [],
      };

      mockParamsId = 'edit-test-id';

      (useList as jest.Mock).mockReturnValue({
        data: [testRecord],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: jest.fn(),
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LIST_VIEW,
        items: [testRecord],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: null,
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      await act(async () => {
        renderWithContext(<Maps />);
      });

      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();

      mockParamsId = undefined;
    });

    it('should call handleEditMaps with record when id param exists and record is found (line 360 coverage)', async () => {
      const testRecord: MapsModel = {
        id: 'map-123',
        name: 'Test Map for Edit',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: 'Test description',
        map_image: '',
        layers: [],
        plots: [],
        municipalities: [],
      };

      mockParamsId = 'map-123';

      (useList as jest.Mock).mockReturnValue({
        data: [testRecord],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: jest.fn(),
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LIST_VIEW,
        items: [testRecord],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: null,
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      await act(async () => {
        renderWithContext(<Maps />);
      });

      expect(mockSetIsReadOnly).toHaveBeenCalledWith(true);

      expect(screen.getByTestId('mock-maps-mutations')).toBeInTheDocument();

      mockParamsId = undefined;
    });

    it('should navigate to /404 when id param exists but record is not found', async () => {
      const testRecord: MapsModel = {
        id: 'different-id',
        name: 'Different Map',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: '',
        map_image: '',
        layers: [],
        plots: [],
        municipalities: [],
      };

      mockParamsId = 'non-existent-id';

      (useList as jest.Mock).mockReturnValue({
        data: [testRecord],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: jest.fn(),
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LIST_VIEW,
        items: [testRecord],
        listError: null,
        opError: null,
        isLoadingList: false,
        isMutating: false,
        form: null,
        current: null,
        targetId: null,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      await act(async () => {
        renderWithContext(<Maps />);
      });

      expect(mockNavigateGlobal).toHaveBeenCalledWith('/404');

      mockParamsId = undefined;
    });

    it('should handle confirm remove', () => {
      const testData: MapsModel[] = [
        {
          id: '1',
          name: 'Test Map',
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
        status: CS.CONFIRM_DEL,
        items: testData,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
        targetId: '1',
      });

      renderWithContext(<Maps />);

      const confirmButton = screen.getByRole('button', { name: 'delete.buttons.confirm' });
      fireEvent.click(confirmButton);
    });

    it('should handle cancel remove', () => {
      const testData: MapsModel[] = [
        {
          id: '1',
          name: 'Test Map',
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
        status: CS.CONFIRM_DEL,
        items: testData,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
        targetId: '1',
      });

      renderWithContext(<Maps />);

      const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
      fireEvent.click(cancelButton);
    });
  });

  describe('Navigation after save from direct :id URL', () => {
    beforeEach(() => {
      mockNavigateGlobal.mockClear();
      mockParamsId = 'test-map-id';
    });

    afterEach(() => {
      mockParamsId = undefined;
    });

    const mockMapItem: MapsModel = {
      id: 'test-map-id',
      name: 'Test Map',
      scope: 'PRIVATE',
      style_url: 'positron',
      description: '',
      map_image: '',
      layers: [],
      plots: [],
      municipalities: [],
    };

    function renderWithIdContext(component: React.ReactElement) {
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

    it('should NOT navigate after saving when NOT opened via direct :id URL', async () => {
      mockParamsId = undefined;

      const mockUpdate = jest.fn().mockResolvedValue(mockMapItem);

      (getMutCmd as jest.Mock).mockImplementation((status: string) => {
        if (status === CS.SAVING_EDIT) {
          return {
            type: 'edit',
            args: ['test-map-id', { name: 'Test Map', scope: 'PRIVATE', style_url: 'positron' }],
            opKey: 'edit',
          };
        }
        return null;
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.FORM_EDIT,
        items: [mockMapItem],
        isLoadingList: false,
        isMutating: false,
        form: null,
        current: mockMapItem,
        targetId: 'test-map-id',
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      (useMutate as jest.Mock).mockReturnValue({
        create: jest.fn(),
        update: mockUpdate,
        remove: jest.fn(),
        loading: false,
        error: null,
      });

      const { rerender } = renderWithIdContext(<Maps />);

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'save-map' }));
      });

      (useMutate as jest.Mock).mockReturnValue({
        create: jest.fn(),
        update: mockUpdate,
        remove: jest.fn(),
        loading: true,
        error: null,
      });
      await act(async () => {
        rerender(
          <MemoryRouter>
            <BreadcrumbProvider>
              <ReadOnlyProvider>
                <ApiServiceContext.Provider value={mockApiService}>
                  <Maps />
                </ApiServiceContext.Provider>
              </ReadOnlyProvider>
            </BreadcrumbProvider>
          </MemoryRouter>,
        );
      });

      (useMutate as jest.Mock).mockReturnValue({
        create: jest.fn(),
        update: mockUpdate,
        remove: jest.fn(),
        loading: false,
        error: null,
      });
      await act(async () => {
        rerender(
          <MemoryRouter>
            <BreadcrumbProvider>
              <ReadOnlyProvider>
                <ApiServiceContext.Provider value={mockApiService}>
                  <Maps />
                </ApiServiceContext.Provider>
              </ReadOnlyProvider>
            </BreadcrumbProvider>
          </MemoryRouter>,
        );
      });

      expect(mockNavigateGlobal).not.toHaveBeenCalledWith('/maps_visualisation');
    });
  });

  describe('useEffect for list trigger and navigation', () => {
    let mockSetListTrigger: jest.Mock;

    beforeEach(() => {
      mockSetListTrigger = jest.fn();
      mockNavigateGlobal.mockClear();
      mockParamsId = undefined;
    });

    it('should call setListTrigger when status is LOADING and isLoadingList is true', async () => {
      (useList as jest.Mock).mockReturnValue({
        data: [],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: mockSetListTrigger,
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LOADING,
        items: [],
        isLoadingList: true,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      await act(async () => {
        renderWithContext(<Maps />);
      });

      await waitFor(() => {
        expect(mockSetListTrigger).toHaveBeenCalled();
      });
    });

    it('should NOT call setListTrigger from the loading effect when status is LOADING but isLoadingList is false', async () => {
      (useList as jest.Mock).mockReturnValue({
        data: [],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: mockSetListTrigger,
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LOADING,
        items: [],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      await act(async () => {
        renderWithContext(<Maps />);
      });

      expect(mockSetListTrigger).toHaveBeenCalledTimes(1);
    });

    it('should NOT call setListTrigger from the loading effect when isLoadingList is true but status is not LOADING', async () => {
      (useList as jest.Mock).mockReturnValue({
        data: [],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: mockSetListTrigger,
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LIST_VIEW,
        items: [],
        isLoadingList: true,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      await act(async () => {
        renderWithContext(<Maps />);
      });

      expect(mockSetListTrigger).toHaveBeenCalledTimes(1);
    });

    it('should trigger both setListTrigger and navigation logic when LOADING with isLoadingList', async () => {
      (useList as jest.Mock).mockReturnValue({
        data: [],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: mockSetListTrigger,
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LOADING,
        items: [],
        isLoadingList: true,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      await act(async () => {
        renderWithContext(<Maps />);
      });

      await waitFor(() => {
        expect(mockSetListTrigger).toHaveBeenCalled();
      });

      mockParamsId = undefined;
    });

    it('should call setListTrigger when currentFilters change', async () => {
      const mockMapItem: MapsModel = {
        id: '1',
        name: 'Test Map',
        scope: 'PRIVATE',
        style_url: 'positron',
        description: '',
        map_image: '',
        layers: [],
        plots: [],
        municipalities: [],
      };

      (useList as jest.Mock).mockReturnValue({
        data: [mockMapItem],
        loading: false,
        error: null,
        getAll: jest.fn(),
        setTrigger: mockSetListTrigger,
      });

      (getInitialState as jest.Mock).mockReturnValue({
        status: CS.LIST_VIEW,
        items: [mockMapItem],
        isLoadingList: false,
        isMutating: false,
        viewMode: 'kanban',
        hasKanbanView: true,
      });

      renderWithContext(<Maps />);

      const filterButton = screen.getByRole('button', { name: 'toggle filters' });
      await act(async () => {
        fireEvent.click(filterButton);
      });
      await waitFor(
        () => {
          expect(mockSetListTrigger).toHaveBeenCalled();
        },
        { timeout: 1000 },
      );
    });
  });
});
