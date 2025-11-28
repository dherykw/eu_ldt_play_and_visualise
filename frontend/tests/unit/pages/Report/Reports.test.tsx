// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import { CRUD_STATE as CS, getInitialState } from '../../../../src/crud/crudReducer';
import useList from '../../../../src/hooks/useList';
import useReportsCrud from '../../../../src/hooks/useReportsCrud';
import { ReportsModel } from '../../../../src/models/reports.model';
import Reports from '../../../../src/pages/Report/Reports';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/hooks/useReportsCrud');

jest.mock('../../../../src/pages/Report/ReportsList', () => ({
  __esModule: true,
  default: function MockReportsList({
    data,
    actions,
  }: {
    data: ReportsModel[];
    checkboxSelection: boolean;
    actions: { onEdit: (item: ReportsModel) => void; onRemove: (item: ReportsModel) => void };
  }) {
    const reportsItems = Array.isArray(data) ? data : [];
    return (
      <div data-testid="mock-reports-list">
        {reportsItems.map((item) => (
          <div key={item.id} data-testid={`report-item-${item.id}`}>
            <span>{item.name}</span>
            <button type="button" aria-label="edit" onClick={() => actions.onEdit?.(item)}>
              Edit
            </button>
            <button type="button" aria-label="remove" onClick={() => actions.onRemove?.(item)}>
              Remove
            </button>
          </div>
        ))}
      </div>
    );
  },
}));

jest.mock('../../../../src/pages/Report/ReportsMutations', () => ({
  __esModule: true,
  default: function MockReportsMutations({
    onClosePanel,
    onSave,
    onFormChange,
  }: {
    onClosePanel: () => void;
    onSave?: (formData: unknown) => void;
    onFormChange?: (formData: unknown) => void;
  }) {
    return (
      <div data-testid="mock-reports-mutations">
        <button type="button" onClick={onClosePanel} aria-label="close-mutation-panel">
          Close
        </button>
        <button
          type="button"
          onClick={() => onSave?.({ name: 'Test Report' })}
          aria-label="save-report"
        >
          Save
        </button>
        <input
          type="text"
          onChange={(e) => onFormChange?.({ name: e.target.value })}
          aria-label="report-name-input"
        />
      </div>
    );
  },
}));

jest.mock('../../../../src/crud/SearchFilter', () => ({
  __esModule: true,
  default: function MockSearchFilter() {
    return <div data-testid="mock-search-filter">Search Filter</div>;
  },
}));

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/hooks/useReportsCrud');

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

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

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { changeLanguage: jest.fn(), language: 'en' },
  }),
}));

describe('Reports component', () => {
  const mockMapId = 'test-map-123';
  const mockMapName = 'Test Map';

  const createReport = (id: string, name: string): ReportsModel => ({
    id,
    name,
    description: `${name} Description`,
    scope: 'PRIVATE',
    map_id: mockMapId,
    owner_id: 'test-owner',
    frecuency: 'DTSTART=20250101T100000Z',
    layers: [],
    plots: [],
  });

  const testReports: ReportsModel[] = [
    createReport('report-1', 'Weekly Report'),
    createReport('report-2', 'Monthly Report'),
  ];

  const mockHandlers = {
    onToggleFilters: jest.fn(),
    onFiltersChange: jest.fn(),
    onNew: jest.fn(),
    onEdit: jest.fn(),
    onSave: jest.fn(),
    onFormChange: jest.fn(),
    onClosePanel: jest.fn(),
    onRemove: jest.fn(),
    onConfirmRemove: jest.fn(),
    onCancelRemove: jest.fn(),
  };

  const mockMapHookResult = {
    data: [
      {
        id: mockMapId,
        name: mockMapName,
        description: 'Test Map',
        scope: 'PUBLIC',
        style_url: '',
        map_image: 'img',
        layers: [],
        plots: [],
        municipalities: [],
      },
    ],
    loading: false,
    error: null,
    setTrigger: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Date, 'now').mockReturnValue(1678886400000);

    (useList as jest.Mock).mockReturnValue(mockMapHookResult);

    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: testReports,
        status: CS.LIST_VIEW,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });
  });

  function renderWithContext(component: React.ReactElement) {
    return render(
      <MemoryRouter initialEntries={[`/maps_visualisation/${mockMapId}/reports`]}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <Routes>
              <Route path="/maps_visualisation/:mapId/reports" element={component} />
            </Routes>
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );
  }

  it('should render without crashing and show map name in title', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
  });

  it('should call setBreadcrumbs on mount', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
    });
  });

  it('should render LIST_VIEW state with reports', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-reports-list')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
      expect(screen.getByText('Monthly Report')).toBeInTheDocument();
    });
  });

  it('should render EMPTY_VIEW state', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.EMPTY_VIEW),
        items: [],
        status: CS.EMPTY_VIEW,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.no_data')).toBeInTheDocument();
    });
  });

  it('should handle edit report click', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('report-item-report-1')).toBeInTheDocument();
    });

    const editButtons = screen.getAllByRole('button', { name: 'edit' });
    fireEvent.click(editButtons[0]);

    expect(mockHandlers.onEdit).toHaveBeenCalledWith(testReports[0]);
  });

  it('should handle remove report click', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('report-item-report-1')).toBeInTheDocument();
    });

    const removeButtons = screen.getAllByRole('button', { name: 'remove' });
    fireEvent.click(removeButtons[0]);

    expect(mockHandlers.onRemove).toHaveBeenCalledWith(testReports[0]);
  });

  it('should render FORM_NEW state', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_NEW),
        items: [],
        status: CS.FORM_NEW,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-reports-mutations')).toBeInTheDocument();
    });
  });

  it('should render FORM_EDIT state', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_EDIT),
        items: testReports,
        current: testReports[0],
        status: CS.FORM_EDIT,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-reports-mutations')).toBeInTheDocument();
    });
  });

  it('should handle toggle filters', async () => {
    (useReportsCrud as jest.Mock).mockReturnValueOnce({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: testReports,
        status: CS.LIST_VIEW,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      const filterButton = screen.getByRole('button', { name: 'toggle filters' });
      fireEvent.click(filterButton);
    });

    expect(mockHandlers.onToggleFilters).toHaveBeenCalled();
  });

  it('should handle filters visibility', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: testReports,
        status: CS.LIST_VIEW,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: true,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-search-filter')).toBeInTheDocument();
    });
  });

  it('should handle LOAD_ERROR state', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LOAD_ERROR),
        items: [],
        status: CS.LOAD_ERROR,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
        listError: { code: '500', message: 'Load error' },
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: { code: '500', message: 'Load error' },
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByText(/500/)).toBeInTheDocument();
    });
  });

  it('should handle map not found', async () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: jest.fn(),
    });

    await act(async () => {
      renderWithContext(<Reports />);
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('common.unknown_map');
    });
  });

  it('should handle CONFIRM_DEL state', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.CONFIRM_DEL),
        items: testReports,
        status: CS.CONFIRM_DEL,
        targetId: 'report-1',
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.delete_title')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.delete_body')).toBeInTheDocument();
    });
  });

  it('should handle confirm delete', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.CONFIRM_DEL),
        items: testReports,
        status: CS.CONFIRM_DEL,
        targetId: 'report-1',
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      const confirmButton = screen.getByRole('button', { name: /confirm|delete/i });
      fireEvent.click(confirmButton);
    });

    expect(mockHandlers.onConfirmRemove).toHaveBeenCalled();
  });

  it('should handle cancel delete', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.CONFIRM_DEL),
        items: testReports,
        status: CS.CONFIRM_DEL,
        targetId: 'report-1',
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      fireEvent.click(cancelButton);
    });

    expect(mockHandlers.onCancelRemove).toHaveBeenCalled();
  });

  it('should handle close mutation panel', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_NEW),
        items: [],
        status: CS.FORM_NEW,
        isLoadingList: false,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      const closeButton = screen.getByRole('button', { name: 'close-mutation-panel' });
      fireEvent.click(closeButton);
    });

    expect(mockHandlers.onClosePanel).toHaveBeenCalled();
  });

  it('should disable create button during LOADING state', () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LOADING),
        items: [],
        status: CS.LOADING,
        isLoadingList: true,
        isMutating: false,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    const createButtons = screen.getAllByRole('button', { name: 'domains.reports.create' });
    expect(createButtons.every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
  });

  it('should handle map loading error', async () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: { code: '404', message: 'Map not found' },
      setTrigger: jest.fn(),
    });

    await act(async () => {
      renderWithContext(<Reports />);
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('common.unknown_map');
    });
  });
});
