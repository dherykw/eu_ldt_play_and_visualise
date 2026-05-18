// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useActiveSession } from '../../../../src/context/ActiveSessionContext';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import useList from '../../../../src/hooks/useList';
import useMutate from '../../../../src/hooks/useMutate';
import { ReportsModel } from '../../../../src/models/reports.model';
import Reports from '../../../../src/pages/Report/Reports';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/hooks/useMutate');
jest.mock('../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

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

function MockUnsavedChangesGuard() {
  return null;
}
MockUnsavedChangesGuard.displayName = 'MockUnsavedChangesGuard';
jest.mock('../../../../src/components/Forms/UnsavedChangesGuard', () => ({
  __esModule: true,
  default: MockUnsavedChangesGuard,
}));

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

jest.mock('../../../../src/pages/Report/hooks/useReportExport', () => ({
  __esModule: true,
  default: () => ({
    isExporting: false,
    handleExport: jest.fn(),
  }),
}));

describe('Reports component', () => {
  const mockMapId = '550e8400-e29b-41d4-a716-446655440000';
  const mockMapName = 'Test Map';
  const mockReportId1 = '550e8400-e29b-41d4-a716-446655440001';
  const mockReportId2 = '550e8400-e29b-41d4-a716-446655440002';

  const createReport = (
    id: string,
    name: string,
    includeMap = true,
    instances?: number,
  ): ReportsModel => ({
    id,
    name,
    description: `${name} Description`,
    scope: 'PRIVATE',
    map_id: mockMapId,
    owner_id: 'test-owner',
    frecuency: 'DTSTART=20250101T100000Z',
    layers: ['550e8400-e29b-41d4-a716-446655440010'],
    plots: [],
    ...(instances !== undefined && { instances }),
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
    createReport(mockReportId1, 'Weekly Report'),
    createReport(mockReportId2, 'Monthly Report'),
  ];

  const mockUseListReturn = {
    data: testReports,
    loading: false,
    error: null,
    setTrigger: jest.fn(),
    pagination: { total: 2, page: 1, pageSize: 10, totalPages: 1 },
    handlePageChange: jest.fn(),
    handlePageSizeChange: jest.fn(),
    currentPageSize: 10,
  };

  const mockUseMutateReturn = {
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    data: null,
    loading: false,
    error: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Date, 'now').mockReturnValue(1678886400000);

    (useActiveSession as jest.Mock).mockReturnValue({
      user: { name: 'Test User', roles: ['ADMIN'] },
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });
    (useList as jest.Mock).mockReturnValue(mockUseListReturn);
    (useMutate as jest.Mock).mockReturnValue(mockUseMutateReturn);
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

  it('should render and load reports from API', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
      expect(screen.getByText('Monthly Report')).toBeInTheDocument();
    });
  });

  it('should display loading state while fetching data', async () => {
    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: [],
      loading: true,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });
  });

  it('should display empty state when no reports exist', async () => {
    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: [],
      loading: false,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.no_data')).toBeInTheDocument();
    });
  });

  it('should display error when API fails', async () => {
    const errorMessage = 'API Error';
    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: [],
      loading: false,
      error: { code: '500', message: errorMessage },
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.load_error')).toBeInTheDocument();
    });
  });

  it('should set correct breadcrumbs with map name', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const lastCallIndex = mockSetBreadcrumbs.mock.calls.length - 1;
      const breadcrumbsArg = mockSetBreadcrumbs.mock.calls[lastCallIndex][0];

      expect(breadcrumbsArg.length).toBe(3);
      expect(breadcrumbsArg[0].label).toBe('domains.maps.home');
      expect(breadcrumbsArg[1].label).toBe(mockMapName);
      expect(breadcrumbsArg[2].label).toBe(`domains.reports.home ${mockMapName}`);
    });
  });

  it('should trigger edit flow when edit button is clicked', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');

    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const editMenuItem = screen.getByRole('menuitem', { name: /edit|domains\.reports\.edit/i });
      expect(editMenuItem).toBeInTheDocument();
    });

    const editMenuItem = screen.getByRole('menuitem', { name: /edit|domains\.reports\.edit/i });

    act(() => {
      fireEvent.click(editMenuItem);
    });

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });
  });

  it('should show delete confirmation dialog when remove is clicked', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');

    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const deleteMenuItem = screen.getByRole('menuitem', {
        name: /delete|remove|domains\.reports\.delete/i,
      });
      expect(deleteMenuItem).toBeInTheDocument();
    });

    const deleteMenuItem = screen.getByRole('menuitem', {
      name: /delete|remove|domains\.reports\.delete/i,
    });

    act(() => {
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByTestId('mock-pv-confirm-delete-wrapper')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.delete_title')).toBeInTheDocument();
    });
  });

  it('should call delete API when deletion is confirmed', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');

    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const deleteMenuItem = screen.getByRole('menuitem', {
        name: /delete|remove|domains\.reports\.delete/i,
      });
      expect(deleteMenuItem).toBeInTheDocument();
    });

    const deleteMenuItem = screen.getByRole('menuitem', {
      name: /delete|remove|domains\.reports\.delete/i,
    });

    act(() => {
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByTestId('mock-pv-confirm-delete-wrapper')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', { name: /confirm|delete/i });

    act(() => {
      fireEvent.click(confirmButton);
    });

    await waitFor(() => {
      expect(mockUseMutateReturn.remove).toHaveBeenCalledWith(mockReportId1);
    });
  });

  it('should close delete dialog when cancel is clicked', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');

    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const deleteMenuItem = screen.getByRole('menuitem', {
        name: /delete|remove|domains\.reports\.delete/i,
      });
      expect(deleteMenuItem).toBeInTheDocument();
    });

    const deleteMenuItem = screen.getByRole('menuitem', {
      name: /delete|remove|domains\.reports\.delete/i,
    });

    act(() => {
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByTestId('mock-pv-confirm-delete-wrapper')).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: /cancel/i });

    act(() => {
      fireEvent.click(cancelButton);
    });

    await waitFor(() => {
      expect(screen.queryByTestId('mock-pv-confirm-delete-wrapper')).not.toBeInTheDocument();
    });
  });

  it('should extract map name from reports when available', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      const heading = screen.getByText(new RegExp(mockMapName));
      expect(heading.textContent).toContain(mockMapName);
    });
  });

  it('should handle reports without map information', async () => {
    const reportsWithoutMap = [
      createReport(mockReportId1, 'Weekly Report', false),
      createReport(mockReportId2, 'Monthly Report', false),
    ];

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: reportsWithoutMap,
    });

    await act(async () => {
      renderWithContext(<Reports />);
    });

    await waitFor(() => {
      const heading = screen.getByText(/domains\.reports\.home/);
      expect(heading).toBeInTheDocument();
    });
  });

  it('should throw error for invalid map ID', () => {
    const invalidMapId = 'invalid-id';

    expect(() => {
      render(
        <MemoryRouter initialEntries={[`/maps_visualisation/${invalidMapId}/reports`]}>
          <ApiServiceContext.Provider value={mockApiService}>
            <BreadcrumbProvider>
              <Routes>
                <Route path="/maps_visualisation/:mapId/reports" element={<Reports />} />
              </Routes>
            </BreadcrumbProvider>
          </ApiServiceContext.Provider>
        </MemoryRouter>,
      );
    }).toThrow('Invalid map ID');
  });

  it('should handle pagination correctly', async () => {
    const paginatedMockReturn = {
      ...mockUseListReturn,
      pagination: { total: 25, page: 1, pageSize: 10, totalPages: 3 },
    };

    (useList as jest.Mock).mockReturnValue(paginatedMockReturn);

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });
  });

  it('should reload data after successful mutation', async () => {
    const setTriggerMock = jest.fn();
    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      setTrigger: setTriggerMock,
    });

    (useMutate as jest.Mock).mockReturnValue({
      ...mockUseMutateReturn,
      loading: false,
      data: testReports[0],
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(setTriggerMock).toHaveBeenCalled();
    });
  });

  it('should allow user to apply filters and reload filtered data', async () => {
    const setTriggerMock = jest.fn();
    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      setTrigger: setTriggerMock,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const filterButton = screen.getByRole('button', { name: /filter/i });

    act(() => {
      fireEvent.click(filterButton);
    });

    await waitFor(() => {
      const applyButton = screen.getByRole('button', { name: /apply|search/i });
      expect(applyButton).toBeInTheDocument();
    });

    const applyButton = screen.getByRole('button', { name: /apply|search/i });

    act(() => {
      fireEvent.click(applyButton);
    });

    await waitFor(() => {
      expect(setTriggerMock).toHaveBeenCalled();
    });
  });

  it('should set breadcrumbs for all reports view without map context', async () => {
    render(
      <MemoryRouter initialEntries={['/reports']}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <Routes>
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const lastCallIndex = mockSetBreadcrumbs.mock.calls.length - 1;
      const breadcrumbsArg = mockSetBreadcrumbs.mock.calls[lastCallIndex][0];

      expect(breadcrumbsArg.length).toBe(1);
      expect(breadcrumbsArg[0].label).toBe('domains.reports.all_reports');
      expect(breadcrumbsArg[0].path).toBe('/reports');
    });
  });

  it('should update breadcrumbs when editing a report in all reports view', async () => {
    render(
      <MemoryRouter initialEntries={['/reports']}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <Routes>
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');

    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const editMenuItem = screen.getByRole('menuitem', { name: /edit|domains\.reports\.edit/i });
      expect(editMenuItem).toBeInTheDocument();
    });

    const editMenuItem = screen.getByRole('menuitem', { name: /edit|domains\.reports\.edit/i });

    act(() => {
      fireEvent.click(editMenuItem);
    });

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const calls = mockSetBreadcrumbs.mock.calls;
      const lastCall = calls[calls.length - 1][0];

      expect(lastCall.length).toBe(2);
      expect(lastCall[0].label).toBe('domains.reports.all_reports');
      expect(lastCall[1].label).toBe('domains.reports.edit');
    });
  });

  it('should display scope label for private maps not owned by user in all reports view', async () => {
    const privateMapName = 'Private Map';
    const reportsWithPrivateMap: ReportsModel[] = [
      {
        id: mockReportId1,
        name: 'Report with Private Map',
        description: 'Description',
        scope: 'PRIVATE',
        map_id: 'map-123',
        owner_id: 'test-owner',
        frecuency: 'DTSTART=20250101T100000Z',
        layers: [],
        plots: [],
        map: {
          name: privateMapName,
          scope: 'PRIVATE' as const,
          isOwner: false,
          map_image: 'img',
          layers: [],
          plots: [],
        },
      },
    ];

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: reportsWithPrivateMap,
    });

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <Routes>
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(
        screen.getByText(`${privateMapName} (domains.maps.scopeTypes.PRIVATE)`),
      ).toBeInTheDocument();
    });
  });

  it('should open export dialog when export button is clicked from detail view', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');
    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
      expect(detailsMenuItem).toBeInTheDocument();
    });

    const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
    act(() => {
      fireEvent.click(detailsMenuItem);
    });

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /export|common\.export/i })).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /export|common\.export/i });
    act(() => {
      fireEvent.click(exportButton);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.reports.export_dialog_title')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', {
      name: /confirm|domains\.reports\.export_dialog_confirm/i,
    });
    act(() => {
      fireEvent.click(confirmButton);
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.reports.export_dialog_title')).not.toBeInTheDocument();
    });
  });

  it('should navigate to instance history when clicked from detail view', async () => {
    // Mock reports with instances so the instance history link appears
    const reportsWithInstances = [
      createReport(mockReportId1, 'Weekly Report', true, 5),
      createReport(mockReportId2, 'Monthly Report', true, 3),
    ];

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: reportsWithInstances,
    });

    render(
      <MemoryRouter initialEntries={[`/maps_visualisation/${mockMapId}/reports`]}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <Routes>
              <Route path="/maps_visualisation/:mapId/reports" element={<Reports />} />
              <Route
                path="/maps_visualisation/:mapId/reports/:reportId/instances"
                element={<div>Instances</div>}
              />
            </Routes>
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');
    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
      expect(detailsMenuItem).toBeInTheDocument();
    });

    const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
    act(() => {
      fireEvent.click(detailsMenuItem);
    });

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });

    const detailActionButton = screen.getByLabelText('more');
    act(() => {
      fireEvent.click(detailActionButton);
    });

    await waitFor(() => {
      const historyMenuItem = screen.getByRole('menuitem', {
        name: /instance_history|domains\.reports\.instance_history/i,
      });
      expect(historyMenuItem).toBeInTheDocument();
    });

    const historyMenuItem = screen.getByRole('menuitem', {
      name: /instance_history|domains\.reports\.instance_history/i,
    });
    act(() => {
      fireEvent.click(historyMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('Instances')).toBeInTheDocument();
    });
  });

  it('should open delete dialog when delete is clicked from detail view', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');
    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
      expect(detailsMenuItem).toBeInTheDocument();
    });

    const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
    act(() => {
      fireEvent.click(detailsMenuItem);
    });

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });

    const detailActionButton = screen.getByLabelText('more');
    act(() => {
      fireEvent.click(detailActionButton);
    });

    await waitFor(() => {
      const deleteMenuItem = screen.getByRole('menuitem', { name: /remove|common\.remove/i });
      expect(deleteMenuItem).toBeInTheDocument();
    });

    const deleteMenuItem = screen.getByRole('menuitem', { name: /remove|common\.remove/i });
    act(() => {
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.reports.delete_title')).toBeInTheDocument();
    });
  });

  it('should not show create button when user is not logged in', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    const readOnlyReports = testReports.map((report) => ({
      ...report,
      actions: { readOnly: true },
    }));

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: readOnlyReports,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    expect(screen.queryByText('domains.reports.create_button')).not.toBeInTheDocument();
  });

  it('should not show edit/delete actions in list when user is not logged in', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    const readOnlyReports = testReports.map((report) => ({
      ...report,
      actions: { readOnly: true },
    }));

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: readOnlyReports,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');
    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      expect(
        screen.queryByRole('menuitem', { name: /edit|common\.edit/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('menuitem', { name: /remove|common\.remove/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('should not show edit, delete or export actions in detail view when user is not logged in', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    const readOnlyReports = testReports.map((report) => ({
      ...report,
      actions: { readOnly: true },
    }));

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: readOnlyReports,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');
    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
      expect(detailsMenuItem).toBeInTheDocument();
    });

    const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
    act(() => {
      fireEvent.click(detailsMenuItem);
    });

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });

    expect(
      screen.queryByRole('button', { name: /export|common\.export/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('more')).not.toBeInTheDocument();
  });

  it('should show only empty state title without action button for anonymous user with no map-specific reports', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: [],
      loading: false,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.no_data')).toBeInTheDocument();
    });

    expect(
      screen.queryByRole('button', { name: /create|domains\.reports\.create/i }),
    ).not.toBeInTheDocument();
  });

  it('should show only empty state title without go-to-maps button for anonymous user with no all-reports', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: [],
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <Routes>
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.reports.all_reports_no_data')).toBeInTheDocument();
    });

    expect(
      screen.queryByRole('button', {
        name: /all_reports_button|domains\.reports\.all_reports_button/i,
      }),
    ).not.toBeInTheDocument();
  });

  it('should navigate to maps when action button is clicked in empty all reports view', async () => {
    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: [],
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <BreadcrumbProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <Routes>
              <Route path="/reports" element={<Reports />} />
              <Route path="/maps" element={<div>Maps Page</div>} />
            </Routes>
          </ApiServiceContext.Provider>
        </BreadcrumbProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.reports.all_reports_no_data')).toBeInTheDocument();
    });

    const actionButton = screen.getByRole('button', {
      name: /all_reports_button|domains\.reports\.all_reports_button/i,
    });
    act(() => {
      fireEvent.click(actionButton);
    });

    await waitFor(() => {
      expect(screen.getByText('Maps Page')).toBeInTheDocument();
    });
  });

  it('should not show edit/delete actions in detail view when report is readOnly', async () => {
    const readOnlyReports = testReports.map((report) => ({
      ...report,
      instances: 1,
      actions: { readOnly: true },
    }));

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: readOnlyReports,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');
    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
      expect(detailsMenuItem).toBeInTheDocument();
    });

    const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
    act(() => {
      fireEvent.click(detailsMenuItem);
    });

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });

    const headerMoreButton = screen.queryByLabelText('more');
    if (headerMoreButton) {
      act(() => {
        fireEvent.click(headerMoreButton);
      });

      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: /common\.edit/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: /common\.remove/i })).not.toBeInTheDocument();
      });
    }
  });

  it('should show edit/delete actions in detail view when report is not readOnly', async () => {
    const editableReports = testReports.map((report) => ({
      ...report,
      instances: 1,
      actions: { readOnly: false },
    }));

    (useList as jest.Mock).mockReturnValue({
      ...mockUseListReturn,
      data: editableReports,
    });

    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByText('Weekly Report')).toBeInTheDocument();
    });

    const actionButtons = screen.getAllByLabelText('more');
    act(() => {
      fireEvent.click(actionButtons[0]);
    });

    await waitFor(() => {
      const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
      expect(detailsMenuItem).toBeInTheDocument();
    });

    const detailsMenuItem = screen.getByRole('menuitem', { name: /details|common\.details/i });
    act(() => {
      fireEvent.click(detailsMenuItem);
    });

    await waitFor(() => {
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });

    const headerMoreButton = screen.getByLabelText('more');
    act(() => {
      fireEvent.click(headerMoreButton);
    });

    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: /common\.edit/i })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: /common\.remove/i })).toBeInTheDocument();
    });
  });
});
