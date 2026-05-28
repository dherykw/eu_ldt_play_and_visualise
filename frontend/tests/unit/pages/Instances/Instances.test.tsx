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
import * as useListModule from '../../../../src/hooks/useList';
import { InstanceModel } from '../../../../src/models/instances.model';
import Instances from '../../../../src/pages/Instances/Instances';
import { IApiService } from '../../../../src/services/api/IApiService';

interface Breadcrumb {
  label: string;
  path?: string;
}

jest.mock('../../../../src/hooks/useList');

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

describe('Instances Component', () => {
  const mockApiService: IApiService = {
    getAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    request: jest.fn(),
    subscribeToSse: jest.fn(),
  };

  const mockUseList = useListModule.default as jest.MockedFunction<typeof useListModule.default>;

  const mockInstancesData: InstanceModel[] = [
    {
      id: 'instance-1',
      report_id: 'report-1',
      created_at: new Date('2024-01-15T10:30:00Z'),
      report: {
        id: 'report-1',
        name: 'Test Report',
        owner_id: 'owner-1',
        scope: 'PUBLIC',
        map_id: 'map-1',
        map: {
          name: 'Test Map',
        },
      },
    },
    {
      id: 'instance-2',
      report_id: 'report-1',
      created_at: new Date('2024-01-16T11:45:00Z'),
      report: {
        id: 'report-1',
        name: 'Test Report',
        owner_id: 'owner-1',
        scope: 'PUBLIC',
        map_id: 'map-1',
        map: {
          name: 'Test Map',
        },
      },
    },
  ];

  const mockSetTrigger = jest.fn();
  const mockGetAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockSetBreadcrumbs.mockClear();

    mockUseList.mockReturnValue({
      data: mockInstancesData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });
  });

  const renderComponent = (mapId = 'map-1', reportId = 'report-1') => {
    return render(
      <MemoryRouter initialEntries={[`/maps/${mapId}/reports/${reportId}/instances`]}>
        <ApiServiceContext.Provider value={mockApiService}>
          <BreadcrumbProvider>
            <Routes>
              <Route path="/maps/:mapId/reports/:reportId/instances" element={<Instances />} />
            </Routes>
          </BreadcrumbProvider>
        </ApiServiceContext.Provider>
      </MemoryRouter>,
    );
  };

  it('should render without crashing', () => {
    renderComponent();
    expect(screen.getByTestId('instances-container')).toBeInTheDocument();
  });

  it('should render page header with correct title', () => {
    renderComponent();
    expect(screen.getByText('domains.reports.instances_of Test Report')).toBeInTheDocument();
  });

  it('should render instances list when data is available', () => {
    renderComponent();
    const dataGrid = screen.getByRole('grid');
    expect(dataGrid).toBeInTheDocument();
  });

  it('should render empty state when no instances available', () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();
    expect(screen.getByText('domains.reports.no_instances')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.click_run_report')).toBeInTheDocument();
  });

  it('should render error alert when there is an error', () => {
    const customError = {
      message: 'Failed to load instances',
      code: '500',
      name: 'ServerError',
      category: 'server' as const,
    };

    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: customError,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();
    expect(screen.getByText(/domains.reports.load_error/i)).toBeInTheDocument();
  });

  it('should not render instances list while loading', () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: true,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('should call useList with correct filters including reportId', () => {
    renderComponent('map-1', 'report-1');

    expect(mockUseList).toHaveBeenCalledWith(
      mockApiService,
      'instances',
      expect.objectContaining({
        filters: expect.arrayContaining([
          expect.objectContaining({ field: 'report_id', op: 'eq', value: 'report-1' }),
        ]),
      }),
      expect.anything(),
    );
  });

  it('should get report and map names from API response', () => {
    renderComponent('map-1', 'report-1');
    expect(screen.getByText('domains.reports.instances_of Test Report')).toBeInTheDocument();
    const dataGrid = screen.getByRole('grid');
    expect(dataGrid).toBeInTheDocument();
    expect(screen.getAllByText('Test Map').length).toBeGreaterThan(0);
  });

  it('should call setTrigger on mount', () => {
    renderComponent();
    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should apply date filters when date range is set', async () => {
    renderComponent();

    expect(mockUseList).toHaveBeenCalledWith(
      mockApiService,
      'instances',
      expect.objectContaining({
        filters: expect.arrayContaining([
          expect.objectContaining({ field: 'report_id', op: 'eq', value: 'report-1' }),
        ]),
      }),
      expect.anything(),
    );

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });
  });

  it('should call handleDateRangeChange when date filters are applied', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should handle filter changes through InstancesFilter', async () => {
    jest.useFakeTimers();
    renderComponent();

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    const searchInput = screen.getByRole('textbox');
    fireEvent.change(searchInput, { target: { value: 'test search' } });

    expect(searchInput).toHaveValue('test search');

    act(() => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => {
      expect(mockSetTrigger).toHaveBeenCalled();
    });

    jest.useRealTimers();
  });

  it('should handle date filters when date panel is opened and closed', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    const filterIcon = screen.getByLabelText('filter icon');
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
    });

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should trigger handleCloseDateFilters when closing date panel', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    const filterIcon = screen.getByLabelText('filter icon');
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
    });

    const closeButton = screen.getByTestId('close-filters-button');
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('filters-panel')).not.toBeInTheDocument();
    });
  });

  it('should apply date range filters and trigger data refresh', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    const filterIcon = screen.getByLabelText('filter icon');
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
    });

    const fromInput = screen
      .getAllByLabelText(/common.from_date/i)
      .find((el) => el.tagName === 'INPUT') as HTMLInputElement;
    const toInput = screen
      .getAllByLabelText(/common.to_date/i)
      .find((el) => el.tagName === 'INPUT') as HTMLInputElement;

    fireEvent.change(fromInput, { target: { value: '01/01/2025' } });
    fireEvent.change(toInput, { target: { value: '31/01/2025' } });

    const applyButton = screen.getByText('common.apply');
    fireEvent.click(applyButton);

    await waitFor(() => {
      expect(mockSetTrigger).toHaveBeenCalled();
    });
  });

  it('should set breadcrumbs with correct structure including map and report names', async () => {
    renderComponent('map-1', 'report-1');

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const breadcrumbsArg = mockSetBreadcrumbs.mock.calls[0][0];

      expect(Array.isArray(breadcrumbsArg)).toBe(true);
      expect(breadcrumbsArg.length).toBe(4);

      const mapNameCrumb = breadcrumbsArg.find((crumb: Breadcrumb) => crumb.label === 'Test Map');
      expect(mapNameCrumb).toBeDefined();
      expect(mapNameCrumb).toHaveProperty('label', 'Test Map');
    });
  });

  it('should include all required breadcrumbs in correct order', async () => {
    renderComponent('map-1', 'report-1');

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const breadcrumbsArg = mockSetBreadcrumbs.mock.calls[0][0];

      const labels = breadcrumbsArg.map((crumb: Breadcrumb) => crumb.label);

      expect(labels).toContain('Test Map');
      expect(labels).toContain('domains.reports.home Test Map');

      const instancesCrumb = breadcrumbsArg.find(
        (crumb: Breadcrumb) => crumb.label === 'domains.reports.instances_of Test Report',
      );
      expect(instancesCrumb).toBeDefined();
    });
  });

  it('should include reports of map breadcrumb with map name', async () => {
    renderComponent('map-1', 'report-1');

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const breadcrumbsArg = mockSetBreadcrumbs.mock.calls[0][0];

      const reportsCrumb = breadcrumbsArg.find((crumb: Breadcrumb) =>
        crumb.label?.includes('domains.reports.home'),
      );
      expect(reportsCrumb).toBeDefined();
      expect(reportsCrumb.label).toContain('Test Map');
    });
  });

  it('should render ErrorOutlineOutlinedIcon in empty state', () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { container } = renderComponent();
    const icon = container.querySelector('svg[data-testid="ErrorOutlineOutlinedIcon"]');
    expect(icon).toBeInTheDocument();
  });

  it('should not show filter icon when no instances are available', () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();
    const filterContainer = screen.queryByTestId('filters-container');
    expect(filterContainer).not.toBeInTheDocument();
  });

  it('should render with error message as string', () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: {
        message: 'Test error message',
        code: 'TEST_ERROR',
        name: 'TestError',
        category: 'other' as const,
      },
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();
    expect(screen.getByText(/Test error message/i)).toBeInTheDocument();
  });

  it('should render with error as non-Error object', () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Server error',
        name: 'ServerError',
        category: 'server' as const,
      },
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();
    expect(screen.getByText(/domains.reports.load_error/i)).toBeInTheDocument();
  });

  it('should render error when it is an instance of Error', () => {
    const error = Object.assign(new Error('Network error'), {
      code: 'NETWORK_ERROR',
      name: 'NetworkError',
      category: 'network' as const,
    });

    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();
    expect(screen.getByText(/Network error/i)).toBeInTheDocument();
  });

  it('should render InstancesList with server-side pagination when pagination data is provided', async () => {
    const mockHandlePageChange = jest.fn();

    mockUseList.mockReturnValue({
      data: mockInstancesData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
      pagination: { total: 25, page: 1, pageSize: 10, totalPages: 3 },
      handlePageChange: mockHandlePageChange,
      handlePageSizeChange: jest.fn(),
      currentPageSize: 10,
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const nextPageButton = screen.getByLabelText('Go to next page');
    fireEvent.click(nextPageButton);

    expect(mockHandlePageChange).toHaveBeenCalledWith(2);
  });

  it('should open publish modal when publish button is clicked', async () => {
    const mockInstancesWithPublishAction: InstanceModel[] = mockInstancesData.map((instance) => ({
      ...instance,
      actions: { canPublish: true },
    }));

    mockUseList.mockReturnValue({
      data: mockInstancesWithPublishAction,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const publishButtons = screen.getAllByLabelText('publish');
    expect(publishButtons.length).toBeGreaterThan(0);

    fireEvent.click(publishButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('domains.instances.publish')).toBeInTheDocument();
    });
  });

  it('should close publish modal and clear publishing instance', async () => {
    const mockInstancesWithPublishAction: InstanceModel[] = mockInstancesData.map((instance) => ({
      ...instance,
      actions: { canPublish: true },
    }));

    mockUseList.mockReturnValue({
      data: mockInstancesWithPublishAction,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const publishButtons = screen.getAllByLabelText('publish');
    fireEvent.click(publishButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('domains.instances.publish')).toBeInTheDocument();
    });

    const cancelButton = screen.getByText('common.cancel');
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
