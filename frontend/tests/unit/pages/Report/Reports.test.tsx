// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import { CRUD_STATE as CS, getInitialState } from '../../../../src/crud/crudReducer';
import useList from '../../../../src/hooks/useList';
import { ReportsModel } from '../../../../src/models/reports.model';
import useReportsCrud from '../../../../src/pages/Report/hooks/useReportsCrud';
import Reports from '../../../../src/pages/Report/Reports';
import { IApiService } from '../../../../src/services/api/IApiService';

interface Breadcrumb {
  label: string;
  path?: string;
}

jest.mock('../../../../src/pages/Report/hooks/useReportsCrud');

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

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/pages/Report/hooks/useReportsCrud');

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

jest.mock('../../../../src/components/Forms/PVConfirmDeleteWrapper', () => {
  function PVConfirmDeleteWrapperMock({
    title,
    content,
    open,
    onCancel,
    onConfirm,
  }: {
    readonly title: string;
    readonly content: string | React.ReactNode;
    readonly open?: boolean;
    readonly onCancel?: () => void;
    readonly onConfirm?: () => void;
  }) {
    if (!open) return null;
    return (
      <div data-testid="mock-pv-confirm-delete-wrapper">
        <h2>{title}</h2>
        <div>{content}</div>
        <button onClick={onCancel}>common.cancel</button>
        <button onClick={onConfirm}>delete.buttons.confirm</button>
      </div>
    );
  }
  PVConfirmDeleteWrapperMock.displayName = 'PVConfirmDeleteWrapperMock';
  return PVConfirmDeleteWrapperMock;
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { changeLanguage: jest.fn(), language: 'en' },
  }),
}));

describe('Reports component', () => {
  const mockMapId = '550e8400-e29b-41d4-a716-446655440000';
  const mockMapName = 'Test Map';

  const createReport = (id: string, name: string, includeMap = true): ReportsModel => ({
    id,
    name,
    description: `${name} Description`,
    scope: 'PRIVATE',
    map_id: mockMapId,
    owner_id: 'test-owner',
    frecuency: 'DTSTART=20250101T100000Z',
    layers: [],
    plots: [],
    ...(includeMap && {
      map: {
        name: mockMapName,
        scope: 'PUBLIC' as const,
        map_image: 'img',
        layers: [],
        plots: [],
      },
    }),
  });

  const testReports: ReportsModel[] = [
    createReport('report-1', 'Weekly Report'),
    createReport('report-2', 'Monthly Report'),
  ];

  const mockHandlers = {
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
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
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
      expect(screen.getByText('Error: Load error')).toBeInTheDocument();
    });
  });

  it('should handle reports without map information', async () => {
    const reportsWithoutMap = [
      createReport('report-1', 'Weekly Report', false),
      createReport('report-2', 'Monthly Report', false),
    ];

    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: reportsWithoutMap,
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

    await act(async () => {
      renderWithContext(<Reports />);
    });

    await waitFor(() => {
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toBeInTheDocument();
      expect(heading.textContent).toBe('domains.reports.home');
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

  it('should disable create button during LOADING state', async () => {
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

    expect(screen.queryByRole('button', { name: 'domains.reports.create_button' })).toBeNull();
  });

  it('should display map name from reports when available', async () => {
    await act(async () => {
      renderWithContext(<Reports />);
    });

    await waitFor(() => {
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading.textContent).toContain(mockMapName);
    });
  });

  it('should set breadcrumbs with map name from reports data', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const lastCall = mockSetBreadcrumbs.mock.calls[mockSetBreadcrumbs.mock.calls.length - 1];
      const breadcrumbsArg = lastCall[0];

      expect(Array.isArray(breadcrumbsArg)).toBe(true);
      expect(breadcrumbsArg.length).toBeGreaterThanOrEqual(3);

      const mapNameCrumb = breadcrumbsArg.find((crumb: Breadcrumb) => crumb.label === mockMapName);
      expect(mapNameCrumb).toBeDefined();
      expect(mapNameCrumb).toHaveProperty('label', mockMapName);
    });
  });

  it('should include reports breadcrumb with map name extracted from reports', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const lastCall = mockSetBreadcrumbs.mock.calls[mockSetBreadcrumbs.mock.calls.length - 1];
      const breadcrumbsArg = lastCall[0];

      const reportsCrumb = breadcrumbsArg.find((crumb: Breadcrumb) =>
        crumb.label?.includes('domains.reports.home'),
      );
      expect(reportsCrumb).toBeDefined();
      expect(reportsCrumb.label).toBe(`domains.reports.home ${mockMapName}`);
    });
  });

  it('should throw error for invalid map ID', () => {
    const invalidMapId = 'invalid-id';

    expect(() => {
      render(
        <MemoryRouter initialEntries={[`/maps/${invalidMapId}/reports`]}>
          <ApiServiceContext.Provider value={mockApiService}>
            <BreadcrumbProvider>
              <Routes>
                <Route path="/maps/:mapId/reports" element={<Reports />} />
              </Routes>
            </BreadcrumbProvider>
          </ApiServiceContext.Provider>
        </MemoryRouter>,
      );
    }).toThrow('Invalid map ID');
  });

  it('should return empty page actions when button is not visible', async () => {
    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(),
        status: CS.FORM_VIEW,
        items: [],
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    const { container } = renderWithContext(<Reports />);

    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });

    const createButtons = screen.queryAllByText('domains.reports.create_button');
    expect(createButtons.length).toBe(0);
  });

  it('should set breadcrumbs with last crumb when in form edit state', async () => {
    const mockReport = createReport('test-report', 'Test Report');

    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(),
        status: CS.FORM_EDIT,
        items: [mockReport],
        current: mockReport,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const breadcrumbsArg = mockSetBreadcrumbs.mock.calls[0][0];
      expect(breadcrumbsArg.length).toBeGreaterThan(3);
    });
  });

  it('should display map name with scope label for non-public maps', async () => {
    const privateMapReports = [
      {
        ...createReport('report-1', 'Weekly Report'),
        map: {
          name: mockMapName,
          scope: 'PRIVATE' as const,
          map_image: 'img',
          layers: [],
          plots: [],
        },
      },
    ];

    (useReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: privateMapReports,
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

    await act(async () => {
      renderWithContext(<Reports />);
    });

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const breadcrumbsArg =
        mockSetBreadcrumbs.mock.calls[mockSetBreadcrumbs.mock.calls.length - 1][0];
      const reportsCrumb = breadcrumbsArg.find(
        (crumb: Breadcrumb) => crumb.label && crumb.label.includes('domains.reports.home'),
      );
      expect(reportsCrumb).toBeDefined();
      expect(reportsCrumb.label).toContain(mockMapName);
      expect(reportsCrumb.label).toContain('domains.maps.scopeTypes.PRIVATE');
    });
  });

  it('should render correctly when pagination data is available from useReportsCrud', async () => {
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
      activeSnackbars: [],
      listHookError: null,
      pagination: { total: 25, page: 1, pageSize: 10, totalPages: 3 },
      currentPageSize: 10,
      handlers: {
        ...mockHandlers,
        onPageChange: jest.fn(),
        onPageSizeChange: jest.fn(),
      },
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.getByTestId('mock-reports-list')).toBeInTheDocument();
    });
  });

  it('should render correctly when pagination data is available from useReportsCrud', async () => {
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
      activeSnackbars: [],
      listHookError: null,
      pagination: { total: 25, page: 1, pageSize: 10, totalPages: 3 },
      currentPageSize: 10,
      handlers: {
        ...mockHandlers,
        onPageChange: jest.fn(),
        onPageSizeChange: jest.fn(),
      },
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.getByTestId('mock-reports-list')).toBeInTheDocument();
    });
  });
});
