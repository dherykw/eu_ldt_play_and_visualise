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
import useList from '../../../../src/hooks/useList';
import useMutate from '../../../../src/hooks/useMutate';
import { ReportsModel } from '../../../../src/models/reports.model';
import Reports from '../../../../src/pages/Report/Reports';
import { IApiService } from '../../../../src/services/api/IApiService';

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
jest.mock('../../../../src/hooks/useMutate');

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

jest.mock('../../../../src/pages/Report/hooks/useReportExport', () => ({
  __esModule: true,
  default: () => ({
    isExporting: false,
    handleExport: jest.fn(),
  }),
}));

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
      expect(screen.getByTestId('mock-reports-list')).toBeInTheDocument();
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
      expect(screen.queryByTestId('mock-reports-list')).not.toBeInTheDocument();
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
      expect(screen.getByTestId('report-item-report-1')).toBeInTheDocument();
    });

    const editButtons = screen.getAllByRole('button', { name: 'edit' });

    act(() => {
      fireEvent.click(editButtons[0]);
    });

    await waitFor(() => {
      expect(screen.queryByTestId('mock-reports-list')).not.toBeInTheDocument();
    });
  });

  it('should show delete confirmation dialog when remove is clicked', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('report-item-report-1')).toBeInTheDocument();
    });

    const removeButtons = screen.getAllByRole('button', { name: 'remove' });

    act(() => {
      fireEvent.click(removeButtons[0]);
    });

    await waitFor(() => {
      expect(screen.getByTestId('mock-pv-confirm-delete-wrapper')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.delete_title')).toBeInTheDocument();
    });
  });

  it('should call delete API when deletion is confirmed', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('report-item-report-1')).toBeInTheDocument();
    });

    const removeButtons = screen.getAllByRole('button', { name: 'remove' });

    act(() => {
      fireEvent.click(removeButtons[0]);
    });

    await waitFor(() => {
      expect(screen.getByTestId('mock-pv-confirm-delete-wrapper')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', { name: /confirm|delete/i });

    act(() => {
      fireEvent.click(confirmButton);
    });

    await waitFor(() => {
      expect(mockUseMutateReturn.remove).toHaveBeenCalledWith('report-1');
    });
  });

  it('should close delete dialog when cancel is clicked', async () => {
    renderWithContext(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId('report-item-report-1')).toBeInTheDocument();
    });

    const removeButtons = screen.getAllByRole('button', { name: 'remove' });

    act(() => {
      fireEvent.click(removeButtons[0]);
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
      createReport('report-1', 'Weekly Report', false),
      createReport('report-2', 'Monthly Report', false),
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
      expect(screen.getByTestId('mock-reports-list')).toBeInTheDocument();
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
});
