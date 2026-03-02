// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import { CRUD_STATE as CS, getInitialState } from '../../../../src/crud/crudReducer';
import useList from '../../../../src/hooks/useList';
import { MapsModel } from '../../../../src/models/maps.model';
import { ReportsModel } from '../../../../src/models/reports.model';
import AllReports from '../../../../src/pages/Report/AllReports';
import useAllReportsCrud from '../../../../src/pages/Report/hooks/useAllReportsCrud';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/pages/Report/hooks/useAllReportsCrud');
jest.mock('../../../../src/hooks/useList');

jest.mock('../../../../src/pages/Report/AllReportsList', () => ({
  __esModule: true,
  default: function MockAllReportsList({
    data,
    actions,
  }: {
    data: ReportsModel[];
    checkboxSelection: boolean;
    actions: {
      onEdit: (item: ReportsModel) => void;
      onRemove: (item: ReportsModel) => void;
      onDetails: (item: ReportsModel) => void;
      onInstanceHistory: (item: ReportsModel) => void;
    };
  }) {
    const reportsItems = Array.isArray(data) ? data : [];
    return (
      <div data-testid="mock-all-reports-list">
        {reportsItems.map((item) => (
          <div key={item.id} data-testid={`report-item-${item.id}`}>
            <span>{item.name}</span>
            <span data-testid={`map-name-${item.id}`}>{item.map?.name ?? 'Unknown'}</span>
            <button type="button" aria-label="edit" onClick={() => actions.onEdit?.(item)}>
              Edit
            </button>
            <button type="button" aria-label="remove" onClick={() => actions.onRemove?.(item)}>
              Remove
            </button>
            <button type="button" aria-label="details" onClick={() => actions.onDetails?.(item)}>
              Details
            </button>
            <button
              type="button"
              aria-label="instance-history"
              onClick={() => actions.onInstanceHistory?.(item)}
            >
              History
            </button>
          </div>
        ))}
      </div>
    );
  },
}));

jest.mock('../../../../src/pages/Report/ReportsForm/ReportsForm', () => ({
  __esModule: true,
  ReportsFormAdapter: function MockReportsFormAdapter({
    onClosePanel,
    onSave,
    onFormChange,
  }: {
    readonly onClosePanel: () => void;
    readonly onSave?: (formData: unknown) => void;
    readonly onFormChange?: (formData: unknown) => void;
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

jest.mock('../../../../src/components/Forms/PVConfirmDelete', () => {
  function PVConfirmDeleteMock({
    title,
    content,
    open,
    onCancel,
    onConfirm,
  }: {
    readonly title: string;
    readonly content: string | React.ReactNode;
    readonly open: boolean;
    readonly onCancel: () => void;
    readonly onConfirm: () => void;
  }) {
    if (!open) return null;
    return (
      <div data-testid="mock-pv-confirm-delete">
        <h2>{title}</h2>
        <div>{content}</div>
        <button onClick={onCancel}>common.cancel</button>
        <button onClick={onConfirm}>delete.buttons.confirm</button>
      </div>
    );
  }
  PVConfirmDeleteMock.displayName = 'PVConfirmDeleteMock';
  return PVConfirmDeleteMock;
});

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

describe('AllReports component', () => {
  const mockMap1: MapsModel = {
    id: 'map-1',
    name: 'Test Map 1',
    description: 'Test Map Description',
    scope: 'PUBLIC',
    style_url: 'https://test.com/style.json',
    map_image: 'test.png',
    layers: [],
    plots: [],
    municipalities: [],
  };

  const mockMap2: MapsModel = {
    id: 'map-2',
    name: 'Test Map 2',
    description: 'Another Map',
    scope: 'PRIVATE',
    style_url: 'https://test.com/style2.json',
    map_image: 'test2.png',
    layers: [],
    plots: [],
    municipalities: [],
  };

  const createReport = (
    id: string,
    name: string,
    mapId: string,
    mapName: string,
    mapScope: 'PUBLIC' | 'PRIVATE' | 'RESTRICTED' = 'PUBLIC',
    isOwner?: boolean,
  ): ReportsModel => ({
    id,
    name,
    description: `${name} Description`,
    scope: 'PRIVATE',
    map_id: mapId,
    map: {
      name: mapName,
      scope: mapScope,
      isOwner,
      map_image: '',
      layers: [],
      plots: [],
    },
    owner_id: 'test-owner',
    frecuency: 'DTSTART=20250101T100000Z',
    layers: [],
    plots: [],
  });

  const testReports: ReportsModel[] = [
    createReport('report-1', 'Weekly Report', 'map-1', 'Test Map 1', 'PUBLIC', true),
    createReport('report-2', 'Monthly Report', 'map-2', 'Test Map 2', 'PRIVATE', true),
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
    onSwitchToEdit: jest.fn(),
    onDetails: jest.fn(),
    onInstanceHistory: jest.fn(),
    onExport: jest.fn(),
  };

  const mockMapHookResult = {
    data: [mockMap1, mockMap2],
    loading: false,
    error: null,
    setTrigger: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Date, 'now').mockReturnValue(1678886400000);

    (useList as jest.Mock).mockReturnValue(mockMapHookResult);

    (useAllReportsCrud as jest.Mock).mockReturnValue({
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
      <MemoryRouter initialEntries={['/all-reports']}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            {component}
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );
  }

  it('should render without crashing', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });
  });

  it('should call setBreadcrumbs on mount', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
    });
  });

  it('should render LIST_VIEW state with reports', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-all-reports-list')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
      expect(screen.getByText('Monthly Report')).toBeInTheDocument();
    });
  });

  it('should fetch and display map names', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('map-name-report-1')).toHaveTextContent('Test Map 1');
      expect(screen.getByTestId('map-name-report-2')).toHaveTextContent('Test Map 2');
    });
  });

  it('should render reports with map names from report objects', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('map-name-report-1')).toHaveTextContent('Test Map 1');
      expect(screen.getByTestId('map-name-report-2')).toHaveTextContent('Test Map 2');
    });
  });

  it('should render EMPTY_VIEW state', async () => {
    (useAllReportsCrud as jest.Mock).mockReturnValue({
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

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.all_reports_no_data')).toBeInTheDocument();
      expect(screen.getByTestId('no-records-description')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.all_reports_button')).toBeInTheDocument();
    });
  });

  it('should render FORM_NEW state', async () => {
    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_NEW),
        items: testReports,
        status: CS.FORM_NEW,
        isLoadingList: false,
        isMutating: false,
        current: null,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-reports-mutations')).toBeInTheDocument();
    });
  });

  it('should render FORM_EDIT state', async () => {
    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_EDIT),
        items: testReports,
        status: CS.FORM_EDIT,
        isLoadingList: false,
        isMutating: false,
        current: testReports[0],
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-reports-mutations')).toBeInTheDocument();
    });
  });

  it('should render FORM_VIEW state with ReportsPageHeader', async () => {
    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_VIEW),
        items: testReports,
        status: CS.FORM_VIEW,
        isLoadingList: false,
        isMutating: false,
        current: testReports[0],
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'domains.reports.report_details',
      );
      expect(screen.getByLabelText('more')).toBeInTheDocument();
    });
  });

  it('should handle edit action in view mode', async () => {
    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_VIEW),
        items: testReports,
        status: CS.FORM_VIEW,
        isLoadingList: false,
        isMutating: false,
        current: testReports[0],
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<AllReports />);

    await waitFor(() => {
      const menuButton = screen.getByLabelText('more');
      fireEvent.click(menuButton);
    });

    await waitFor(() => {
      const editMenuItem = screen.getByText('common.edit');
      fireEvent.click(editMenuItem);
    });

    expect(mockHandlers.onSwitchToEdit).toHaveBeenCalled();
  });

  it('should handle delete action in view mode', async () => {
    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_VIEW),
        items: testReports,
        status: CS.FORM_VIEW,
        isLoadingList: false,
        isMutating: false,
        current: testReports[0],
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    renderWithContext(<AllReports />);

    await waitFor(() => {
      const menuButton = screen.getByLabelText('more');
      fireEvent.click(menuButton);
    });

    await waitFor(() => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.reports.delete_title')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', { name: /delete.buttons.confirm/i });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(mockHandlers.onConfirmRemove).toHaveBeenCalledTimes(1);
    });
  });

  it('should handle export action in view mode', async () => {
    const mockExport = jest.fn().mockResolvedValue(undefined);
    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_VIEW),
        items: testReports,
        status: CS.FORM_VIEW,
        isLoadingList: false,
        isMutating: false,
        current: testReports[0],
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: {
        ...mockHandlers,
        onExport: mockExport,
      },
    });

    renderWithContext(<AllReports />);

    await waitFor(async () => {
      const exportButton = screen.getByText('common.export');
      fireEvent.click(exportButton);
      await act(async () => {
        await Promise.resolve();
      });
    });

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', {
      name: 'domains.reports.export_dialog_confirm',
    });
    fireEvent.click(confirmButton);

    expect(mockExport).toHaveBeenCalledWith('report-1');
  });

  it('should handle edit click from list', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      const editButtons = screen.getAllByLabelText('edit');
      fireEvent.click(editButtons[0]);
    });

    expect(mockHandlers.onEdit).toHaveBeenCalledWith(testReports[0]);
  });

  it('should handle remove click from list', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      const removeButtons = screen.getAllByLabelText('remove');
      fireEvent.click(removeButtons[0]);
    });

    expect(mockHandlers.onRemove).toHaveBeenCalledWith(testReports[0]);
  });

  it('should handle details click from list', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      const detailsButtons = screen.getAllByLabelText('details');
      fireEvent.click(detailsButtons[0]);
    });

    expect(mockHandlers.onDetails).toHaveBeenCalledWith(testReports[0]);
  });

  it('should handle instance history click from list', async () => {
    renderWithContext(<AllReports />);

    await waitFor(() => {
      const historyButtons = screen.getAllByLabelText('instance-history');
      fireEvent.click(historyButtons[0]);
    });

    expect(mockHandlers.onInstanceHistory).toHaveBeenCalledWith(testReports[0]);
  });

  it('should update breadcrumbs when status changes', async () => {
    const { rerender } = renderWithContext(<AllReports />);

    const initialCalls = mockSetBreadcrumbs.mock.calls.length;
    expect(initialCalls).toBeGreaterThanOrEqual(1);

    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.FORM_NEW),
        items: testReports,
        status: CS.FORM_NEW,
        isLoadingList: false,
        isMutating: false,
        current: null,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: mockHandlers,
    });

    rerender(
      <MemoryRouter initialEntries={['/all-reports']}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <AllReports />
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(mockSetBreadcrumbs.mock.calls.length).toBeGreaterThan(initialCalls);
    });
  });

  it('should handle empty map names gracefully', async () => {
    const reportsWithoutMapNames: ReportsModel[] = [
      {
        ...createReport('report-1', 'Weekly Report', 'map-1', '', 'PUBLIC', true),
        map: undefined,
      },
      {
        ...createReport('report-2', 'Monthly Report', 'map-2', '', 'PRIVATE', false),
        map: undefined,
      },
    ];

    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: reportsWithoutMapNames,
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

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('map-name-report-1')).toHaveTextContent('Unknown');
      expect(screen.getByTestId('map-name-report-2')).toHaveTextContent('Unknown');
    });
  });

  it('should handle loading maps state', async () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: true,
      error: null,
      setTrigger: jest.fn(),
    });

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-all-reports-list')).toBeInTheDocument();
    });
  });

  it('should not crash when export is called without current report', async () => {
    const mockExport = jest.fn().mockResolvedValue(undefined);
    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: testReports,
        status: CS.LIST_VIEW,
        isLoadingList: false,
        isMutating: false,
        current: null,
        viewMode: 'list',
        hasKanbanView: false,
      },
      currentFilters: [],
      showFilters: false,
      activeSnackbars: [],
      listHookError: null,
      handlers: {
        ...mockHandlers,
        onExport: mockExport,
      },
    });

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-all-reports-list')).toBeInTheDocument();
    });

    expect(screen.queryByLabelText('export-view-button')).not.toBeInTheDocument();
  });

  it('should render with filters when showFilters is true', async () => {
    (useAllReportsCrud as jest.Mock).mockReturnValue({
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

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });
  });

  it('should display map names from report objects', async () => {
    const reportsWithCustomMapNames: ReportsModel[] = [
      createReport('report-1', 'Weekly Report', 'map-1', 'Map One', 'PUBLIC', false),
      createReport('report-2', 'Monthly Report', 'map-2', 'Map Two', 'PRIVATE', true),
      createReport('report-3', 'Daily Report', 'map-3', 'Map Three', 'PRIVATE', false),
      createReport('report-4', 'Hourly Report', 'map-4', 'Map Four', 'RESTRICTED', false),
    ];

    (useAllReportsCrud as jest.Mock).mockReturnValue({
      state: {
        ...getInitialState(CS.LIST_VIEW),
        items: reportsWithCustomMapNames,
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

    renderWithContext(<AllReports />);

    await waitFor(() => {
      expect(screen.getByTestId('map-name-report-1')).toHaveTextContent('Map One');
      expect(screen.getByTestId('map-name-report-2')).toHaveTextContent('Map Two');
      expect(screen.getByTestId('map-name-report-3')).toHaveTextContent(
        'Map Three (domains.maps.scopeTypes.PRIVATE)',
      );
      expect(screen.getByTestId('map-name-report-4')).toHaveTextContent('Map Four');
    });
  });
});
