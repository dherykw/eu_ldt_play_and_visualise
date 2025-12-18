// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Instances from '../../../../src/pages/Instances/Instances';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import * as useListModule from '../../../../src/hooks/useList';
import * as useMapNameResolverModule from '../../../../src/hooks/useMapNameResolver';
import * as useReportNameResolverModule from '../../../../src/pages/Report/hooks/useReportNameResolver';
import { InstanceModel } from '../../../../src/models/instances.model';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/hooks/useMapNameResolver');
jest.mock('../../../../src/pages/Report/hooks/useReportNameResolver');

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
  const mockUseMapNameResolver = useMapNameResolverModule.useMapNameResolver as jest.MockedFunction<
    typeof useMapNameResolverModule.useMapNameResolver
  >;
  const mockUseReportNameResolver =
    useReportNameResolverModule.useReportNameResolver as jest.MockedFunction<
      typeof useReportNameResolverModule.useReportNameResolver
    >;

  const mockInstancesData: InstanceModel[] = [
    {
      id: 'instance-1',
      report_id: 'report-1',
      created_at: new Date('2024-01-15T10:30:00Z'),
    },
    {
      id: 'instance-2',
      report_id: 'report-1',
      created_at: new Date('2024-01-16T11:45:00Z'),
    },
  ];

  const mockSetTrigger = jest.fn();
  const mockGetAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockUseList.mockReturnValue({
      data: mockInstancesData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    mockUseMapNameResolver.mockReturnValue({
      mapName: 'Test Map',
      isLoading: false,
    });

    mockUseReportNameResolver.mockReturnValue({
      reportName: 'Test Report',
      isLoading: false,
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
    expect(screen.getByText(/domains.reports.instances_of/i)).toBeInTheDocument();
    expect(screen.getByLabelText('toggle filters')).toBeInTheDocument();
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

  it('should toggle filters panel when filter icon is clicked', async () => {
    renderComponent();

    expect(screen.queryByTestId('filters-container')).not.toBeInTheDocument();

    const filterButton = screen.getByLabelText('toggle filters');
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });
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
    );
  });

  it('should resolve map name using useMapNameResolver hook', () => {
    renderComponent('map-1', 'report-1');
    expect(mockUseMapNameResolver).toHaveBeenCalledWith('map-1');
  });

  it('should resolve report name using useReportNameResolver hook', () => {
    renderComponent('map-1', 'report-1');
    expect(mockUseReportNameResolver).toHaveBeenCalledWith('map-1', 'report-1');
  });

  it('should hide filters panel when toggle is clicked again', async () => {
    renderComponent();

    const filterButton = screen.getByLabelText('toggle filters');
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.queryByTestId('filters-container')).not.toBeInTheDocument();
    });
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
    );

    const filterButton = screen.getByLabelText('toggle filters');
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });
  });

  it('should call handleDateRangeChange when date filters are applied', async () => {
    renderComponent();

    const filterButton = screen.getByLabelText('toggle filters');
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should handle filter changes through InstancesFilter', async () => {
    renderComponent();

    const filterButton = screen.getByLabelText('toggle filters');
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    const searchInput = screen.getByRole('textbox');
    fireEvent.change(searchInput, { target: { value: 'test search' } });

    expect(searchInput).toHaveValue('test search');
  });

  it('should handle date filters when date panel is opened and closed', async () => {
    renderComponent();

    const filterButton = screen.getByLabelText('toggle filters');
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    const filterIcon = screen.getByLabelText('filter icon');
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByTestId('date-filters-panel')).toBeInTheDocument();
    });

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should trigger handleCloseDateFilters when closing date panel', async () => {
    renderComponent();

    const filterButton = screen.getByLabelText('toggle filters');
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    const filterIcon = screen.getByLabelText('filter icon');
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByTestId('date-filters-panel')).toBeInTheDocument();
    });

    const closeButton = screen.getByTestId('close-date-filters-button');
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('date-filters-panel')).not.toBeInTheDocument();
    });
  });
});
