// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataLayersFilter from '../../../../src/pages/DataLayers/DataLayersFilter';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';
import { useApiService } from '../../../../src/context/ApiServiceContext';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/context/ApiServiceContext');

const mockUseApiService = useApiService as jest.MockedFunction<typeof useApiService>;

describe('DataLayersFilter Component', () => {
  const mockOnFiltersChange = jest.fn();
  const mockGetAll = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
    mockGetAll.mockClear();
    mockUseApiService.mockReturnValue({
      getAll: mockGetAll,
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      request: jest.fn(),
      subscribeToSse: jest.fn(),
    } as unknown as IApiService);
  });

  it('renders without crashing', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('renders search field', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('fetches data sources on mount', async () => {
    const mockDataSources = [
      { id: '1', name: 'Source 1' },
      { id: '2', name: 'Source 2' },
    ];
    mockGetAll.mockResolvedValue(mockDataSources);

    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('dataSources', {
        filters: [],
        page: 1,
        pageSize: 10,
        select: true,
      });
    });
  });

  it('handles null response when fetching data sources', async () => {
    mockGetAll.mockResolvedValue(null);
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('dataSources', {
        filters: [],
        page: 1,
        pageSize: 10,
        select: true,
      });
    });
  });

  it('shows filter panel when filter icon is clicked', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
  });

  it('displays type filter chip when type filter is applied', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }];
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    expect(screen.getByTestId('applied-type-filter-box')).toBeInTheDocument();
    expect(screen.getByText('domains.dataLayers.dataLayerTypes.BASE')).toBeInTheDocument();
  });

  it('displays datasource filter chip when datasource filter is applied', async () => {
    const mockDataSources = [
      { id: 'ds-1', name: 'Test DataSource' },
      { id: 'ds-2', name: 'Another DataSource' },
    ];
    mockGetAll.mockResolvedValue(mockDataSources);

    const filters: IFilter[] = [{ field: 'datasource_id', op: IFilterOperator.EQ, value: 'ds-1' }];

    render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

    await waitFor(() => {
      expect(screen.getByTestId('applied-datasource-filter-box')).toBeInTheDocument();
    });

    expect(screen.getByText('Test DataSource')).toBeInTheDocument();
  });

  it('removes type filter when chip is removed', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [
      { field: 'type', op: IFilterOperator.EQ, value: 'STATIC' },
      { field: 'name', op: IFilterOperator.LK, value: 'test' },
    ];
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    const removeButton = screen.getByTestId('remove-applied-type-filter-box-button');
    fireEvent.click(removeButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'name', op: IFilterOperator.LK, value: 'test' },
    ]);
  });

  it('removes datasource filter when chip is removed', async () => {
    const mockDataSources = [{ id: 'ds-1', name: 'Test DataSource' }];
    mockGetAll.mockResolvedValue(mockDataSources);

    const filters: IFilter[] = [{ field: 'datasource_id', op: IFilterOperator.EQ, value: 'ds-1' }];
    render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

    await waitFor(() => {
      expect(screen.getByTestId('applied-datasource-filter-box')).toBeInTheDocument();
    });

    const removeButton = screen.getByTestId('remove-applied-datasource-filter-box-button');
    fireEvent.click(removeButton);

    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('applies filters when apply button is clicked', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByText('common.apply')).toBeInTheDocument();
    });

    const applyButton = screen.getByText('common.apply').closest('button');
    expect(applyButton).toBeDisabled();
  });

  it('enables apply button when a filter value is selected', async () => {
    mockGetAll.mockResolvedValue([]);
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.dataLayers.fields.type')).toBeInTheDocument();
    });

    const typeSelect = screen
      .getAllByLabelText('domains.dataLayers.fields.type')
      .find((el) => el.tagName !== 'LABEL');
    if (typeSelect) {
      fireEvent.mouseDown(typeSelect);
    }

    await waitFor(() => {
      const option = screen.getByText('domains.dataLayers.dataLayerTypes.BASE');
      fireEvent.click(option);
    });

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('resets filter values when reset button is clicked', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }];
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByText('common.reset')).toBeInTheDocument();
    });

    const resetButton = screen.getByText('common.reset');
    fireEvent.click(resetButton);

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('applies type filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.dataLayers.fields.type')).toBeInTheDocument();
    });

    const typeInput = screen.getByRole('combobox', { name: 'domains.dataLayers.fields.type' });
    await user.click(typeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.dataLayerTypes.BASE')).toBeInTheDocument();
    });

    const option = screen.getByText('domains.dataLayers.dataLayerTypes.BASE');
    await user.click(option);

    await waitFor(() => {
      expect(typeInput).toHaveValue('domains.dataLayers.dataLayerTypes.BASE');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();

    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'type', op: IFilterOperator.EQ, value: 'BASE' },
      ]);
    });
  });

  it('applies datasource filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([
      { id: 'ds-1', name: 'Source 1' },
      { id: 'ds-2', name: 'Source 2' },
    ]);
    render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.dataLayers.fields.dataSource')).toBeInTheDocument();
    });

    const datasourceInput = screen.getByRole('combobox', {
      name: 'domains.dataLayers.fields.dataSource',
    });
    await user.click(datasourceInput);

    await waitFor(() => {
      expect(screen.getByText('Source 1')).toBeInTheDocument();
    });

    const option = screen.getByText('Source 1');
    await user.click(option);

    await waitFor(() => {
      expect(datasourceInput).toHaveValue('Source 1');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();

    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'datasource_id', op: IFilterOperator.EQ, value: 'ds-1' },
      ]);
    });
  });

  it('clears type when autocomplete is cleared', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }];
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      const clearButtons = screen.getAllByTitle('Clear');
      expect(clearButtons.length).toBeGreaterThan(0);
    });

    const clearButtons = screen.getAllByTitle('Clear');
    await user.click(clearButtons[0]);

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('clears data source when autocomplete is cleared', async () => {
    const user = userEvent.setup();
    const mockDataSources = [{ id: 'ds-1', name: 'Source 1' }];
    mockGetAll.mockResolvedValue(mockDataSources);
    const filters: IFilter[] = [
      { field: 'type', op: IFilterOperator.EQ, value: 'BASE' },
      { field: 'datasource_id', op: IFilterOperator.EQ, value: 'ds-1' },
    ];
    await waitFor(() => {
      render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      const clearButtons = screen.getAllByTitle('Clear');
      expect(clearButtons.length).toBeGreaterThan(0);
    });

    const clearButtons = screen.getAllByTitle('Clear');
    await user.click(clearButtons[1]);

    await waitFor(() => {
      const applyButton = screen.getByRole('button', { name: 'common.apply' });
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('handles paginated response when fetching data sources', async () => {
    const mockPaginatedResponse = {
      data: [
        { id: '1', name: 'Source 1' },
        { id: '2', name: 'Source 2' },
      ],
      pagination: {
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    };
    mockGetAll.mockResolvedValue(mockPaginatedResponse);

    const user = userEvent.setup();
    render(<DataLayersFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('dataSources', {
        filters: [],
        page: 1,
        pageSize: 10,
        select: true,
      });
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.dataLayers.fields.dataSource')).toBeInTheDocument();
    });

    const datasourceInput = screen.getByRole('combobox', {
      name: 'domains.dataLayers.fields.dataSource',
    });
    await user.click(datasourceInput);

    await waitFor(() => {
      expect(screen.getByText('Source 1')).toBeInTheDocument();
      expect(screen.getByText('Source 2')).toBeInTheDocument();
    });
  });
});
