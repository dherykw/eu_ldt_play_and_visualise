// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';
import { useActiveSession } from '../../../../src/context/ActiveSessionContext';
import { useApiService } from '../../../../src/context/ApiServiceContext';
import ReportsFilter, {
  getFilterValueForFrequency,
  getFrequencyFromFilterValue,
} from '../../../../src/pages/Report/ReportsFilter';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/context/ApiServiceContext');
jest.mock('../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

const mockUseApiService = useApiService as jest.MockedFunction<typeof useApiService>;

describe('Frequency conversion functions', () => {
  const testCases = [
    { frequency: 'ONE_TIME', filterValue: 'COUNT=1' },
    { frequency: 'CUSTOM', filterValue: 'WKST=MO' },
    { frequency: 'WEEKLY', filterValue: 'WKST=SU' },
    { frequency: 'MONTHLY', filterValue: 'FREQ=MONTHLY' },
  ];

  testCases.forEach(({ frequency, filterValue }) => {
    it(`converts ${frequency} to ${filterValue} and back`, () => {
      expect(getFilterValueForFrequency(frequency)).toBe(filterValue);
      expect(getFrequencyFromFilterValue(filterValue)).toBe(frequency);
    });
  });
});

describe('ReportsFilter Component', () => {
  const mockOnFiltersChange = jest.fn();
  const mockGetAll = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
    mockGetAll.mockClear();
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { name: 'Test User', roles: ['ADMIN'] },
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });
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
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('renders search field', async () => {
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('fetches maps on mount when showMapFilter is true', async () => {
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showMapFilter={true}
        />,
      );
    });
    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('maps', {
        filters: [],
        page: 1,
        pageSize: 10,
        select: true,
      });
    });
  });

  it('does not fetch maps when showMapFilter is false', async () => {
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showMapFilter={false}
        />,
      );
    });
    await waitFor(() => {
      expect(mockGetAll).not.toHaveBeenCalledWith('maps');
    });
  });

  it('does not fetch maps when providedMaps is given', async () => {
    const providedMaps = [{ id: 'provided-1', name: 'Provided Map' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showMapFilter={true}
          providedMaps={providedMaps}
        />,
      );
    });
    await waitFor(() => {
      expect(mockGetAll).not.toHaveBeenCalledWith('maps');
    });
  });

  it('shows filter panel when filter icon is clicked', async () => {
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
  });

  it('displays scope filter chip when applied', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'scope', op: IFilterOperator.EQ, value: 'PUBLIC' }];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    expect(screen.getByTestId('applied-scope-filter-box')).toBeInTheDocument();
  });

  it('displays frequency filter chip when applied', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [
      { field: 'frecuency', op: IFilterOperator.EQ, value: 'FREQ=MONTHLY' },
    ];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    expect(screen.getByTestId('applied-frequency-filter-box')).toBeInTheDocument();
  });

  it('displays map filter chip when applied and showMapFilter is true', async () => {
    const mockMaps = [{ id: 'map-1', name: 'Test Map' }];
    mockGetAll.mockResolvedValue(mockMaps);
    const filters: IFilter[] = [{ field: 'map_id', op: IFilterOperator.EQ, value: 'map-1' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={true}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-map-filter-box')).toBeInTheDocument();
    });
  });

  it('does not display map filter chip when showMapFilter is false', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'map_id', op: IFilterOperator.EQ, value: 'map-1' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={false}
        />,
      );
    });
    expect(screen.queryByTestId('applied-map-filter-box')).not.toBeInTheDocument();
  });

  it('removes scope filter when chip is removed', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'scope', op: IFilterOperator.EQ, value: 'PRIVATE' }];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    const removeButton = screen.getByTestId('remove-applied-scope-filter-box-button');
    fireEvent.click(removeButton);
    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('converts frequency filter value correctly for ONE_TIME', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'frecuency', op: IFilterOperator.EQ, value: 'COUNT=1' }];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-frequency-filter-box')).toBeInTheDocument();
    });
    expect(screen.getByText('domains.reports.frequency.oneTime')).toBeInTheDocument();
  });

  it('converts frequency filter value correctly for WEEKLY', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'frecuency', op: IFilterOperator.EQ, value: 'WKST=SU' }];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-frequency-filter-box')).toBeInTheDocument();
    });
    expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
  });

  it('disables apply button when no filter values are selected', async () => {
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('applies scope filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.reports.fields.scope')).toBeInTheDocument();
    });

    const scopeInput = screen.getByRole('combobox', { name: 'domains.reports.fields.scope' });
    await user.click(scopeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.scope.public')).toBeInTheDocument();
    });

    const publicOption = screen.getByText('domains.reports.scope.public');
    await user.click(publicOption);

    await waitFor(() => {
      expect(scopeInput).toHaveValue('domains.reports.scope.public');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'scope', op: IFilterOperator.EQ, value: 'PUBLIC' },
      ]);
    });
  });

  it('applies frequency filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.reports.fields.frequency')).toBeInTheDocument();
    });

    const frequencyInput = screen.getByRole('combobox', {
      name: 'domains.reports.fields.frequency',
    });
    await user.click(frequencyInput);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.frequency.monthly')).toBeInTheDocument();
    });

    const monthlyOption = screen.getByText('domains.reports.frequency.monthly');
    await user.click(monthlyOption);

    await waitFor(() => {
      expect(frequencyInput).toHaveValue('domains.reports.frequency.monthly');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'frecuency', op: IFilterOperator.LK, value: 'FREQ=MONTHLY' },
      ]);
    });
  });

  it('applies map filter when showMapFilter is true', async () => {
    const user = userEvent.setup();
    const mockMaps = [{ id: 'map-1', name: 'Test Map' }];
    mockGetAll.mockResolvedValue(mockMaps);
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showMapFilter={true}
        />,
      );
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.reports.fields.map')).toBeInTheDocument();
    });

    const mapInput = screen.getByRole('combobox', { name: 'domains.reports.fields.map' });
    await user.click(mapInput);

    await waitFor(() => {
      expect(screen.getByText('Test Map')).toBeInTheDocument();
    });

    const mapOption = screen.getByText('Test Map');
    await user.click(mapOption);

    await waitFor(() => {
      expect(mapInput).toHaveValue('Test Map');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'map_id', op: IFilterOperator.EQ, value: 'map-1' },
      ]);
    });
  });

  it('resets all filters when reset button is clicked', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [
      { field: 'scope', op: IFilterOperator.EQ, value: 'PUBLIC' },
      { field: 'frecuency', op: IFilterOperator.LK, value: 'FREQ=MONTHLY' },
    ];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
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

  it('displays map filter chip with raw value when map not found', async () => {
    const mockMaps = [{ id: 'map-1', name: 'Test Map' }];
    mockGetAll.mockResolvedValue(mockMaps);
    const filters: IFilter[] = [{ field: 'map_id', op: IFilterOperator.EQ, value: 'unknown-id' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={true}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-map-filter-box')).toBeInTheDocument();
      expect(screen.getByText('unknown-id')).toBeInTheDocument();
    });
  });

  it('converts frequency filter value correctly for CUSTOM', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'frecuency', op: IFilterOperator.EQ, value: 'WKST=MO' }];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-frequency-filter-box')).toBeInTheDocument();
    });
    expect(screen.getByText('domains.reports.frequency.custom')).toBeInTheDocument();
  });

  it('converts frequency filter value correctly for default case', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [
      { field: 'frecuency', op: IFilterOperator.EQ, value: 'SOME_CUSTOM_VALUE' },
    ];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-frequency-filter-box')).toBeInTheDocument();
    });
  });

  it('applies filters including name search term', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    const existingFilters: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'test search' },
    ];
    await act(async () => {
      render(
        <ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={existingFilters} />,
      );
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.reports.fields.scope')).toBeInTheDocument();
    });

    const scopeInput = screen.getByRole('combobox', { name: 'domains.reports.fields.scope' });
    await user.click(scopeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.reports.scope.public')).toBeInTheDocument();
    });

    const publicOption = screen.getByText('domains.reports.scope.public');
    await user.click(publicOption);

    await waitFor(() => {
      expect(scopeInput).toHaveValue('domains.reports.scope.public');
    });

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'name', op: IFilterOperator.LK, value: 'test search' },
        { field: 'scope', op: IFilterOperator.EQ, value: 'PUBLIC' },
      ]);
    });
  });

  it('displays map chip with fallback value when map not found in list', async () => {
    mockGetAll.mockResolvedValue([{ id: 'map-1', name: 'Test Map', scope: 'PUBLIC' }]);
    const filters: IFilter[] = [{ field: 'map_id', op: IFilterOperator.EQ, value: 'unknown-id' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={true}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-map-filter-box')).toBeInTheDocument();
      expect(screen.getByText('unknown-id')).toBeInTheDocument();
    });
  });

  it('displays map chip with fallback value when map has no name', async () => {
    mockGetAll.mockResolvedValue([{ id: 'map-2', name: undefined, scope: 'PUBLIC' }]);
    const filters: IFilter[] = [{ field: 'map_id', op: IFilterOperator.EQ, value: 'map-2' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={true}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-map-filter-box')).toBeInTheDocument();
      expect(screen.getByText('map-2')).toBeInTheDocument();
    });
  });

  it('displays frequency chip when filter applied with showMapFilter true', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'frecuency', op: IFilterOperator.EQ, value: 'daily' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={false}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-frequency-filter-box')).toBeInTheDocument();
    });
  });

  it('removes frequency filter when chip is removed', async () => {
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'frecuency', op: IFilterOperator.EQ, value: 'daily' }];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={false}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-frequency-filter-box')).toBeInTheDocument();
    });
    const removeButton = screen.getByTestId('remove-applied-frequency-filter-box-button');
    fireEvent.click(removeButton);
    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('displays map filter chip with raw value when map not found', async () => {
    const mockMaps = [{ id: 'map-1', name: 'Test Map' }];
    mockGetAll.mockResolvedValue(mockMaps);
    const filters: IFilter[] = [
      { field: 'map_id', op: IFilterOperator.EQ, value: 'unknown-map-id' },
    ];
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={filters}
          showMapFilter={true}
        />,
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('applied-map-filter-box')).toBeInTheDocument();
      expect(screen.getByText('unknown-map-id')).toBeInTheDocument();
    });
  });

  it('enables apply button when only scope is selected', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    const scopeInput = screen.getByRole('combobox', { name: 'domains.reports.fields.scope' });
    await user.click(scopeInput);

    const option = screen.getByText('domains.reports.scope.public');
    await user.click(option);

    await waitFor(() => {
      const applyButton = screen.getByRole('button', { name: 'common.apply' });
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('enables apply button when only frequency is selected', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    const frequencyInput = screen.getByRole('combobox', {
      name: 'domains.reports.fields.frequency',
    });
    await user.click(frequencyInput);

    const option = screen.getByText('domains.reports.frequency.weekly');
    await user.click(option);

    await waitFor(() => {
      const applyButton = screen.getByRole('button', { name: 'common.apply' });
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('should not display scope filter when user is not logged in', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });
    mockGetAll.mockResolvedValue([]);

    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
    });

    expect(screen.queryByLabelText('domains.reports.fields.scope')).not.toBeInTheDocument();
  });

  it('should not display scope chip when user is not logged in and scope filter is active', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      setExpiredActiveSession: jest.fn(),
    });
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'scope', op: IFilterOperator.EQ, value: 'PUBLIC' }];

    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    expect(screen.queryByTestId('applied-scope-filter-box')).not.toBeInTheDocument();
  });

  it('enables apply button when only map is selected with showMapFilter true', async () => {
    const user = userEvent.setup();
    const mockMaps = [{ id: 'map-1', name: 'Test Map' }];
    mockGetAll.mockResolvedValue(mockMaps);
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showMapFilter={true}
        />,
      );
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    const mapInput = screen.getByRole('combobox', { name: 'domains.reports.fields.map' });
    await user.click(mapInput);

    const option = screen.getByText('Test Map');
    await user.click(option);

    await waitFor(() => {
      const applyButton = screen.getByRole('button', { name: 'common.apply' });
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('disables apply button when no filters selected with showMapFilter false', async () => {
    mockGetAll.mockResolvedValue([]);
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showMapFilter={false}
        />,
      );
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('applies filters with name filter preserved', async () => {
    const user = userEvent.setup();
    mockGetAll.mockResolvedValue([]);
    const filters: IFilter[] = [{ field: 'name', op: IFilterOperator.LK, value: 'test' }];
    await act(async () => {
      render(<ReportsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    const scopeInput = screen.getByRole('combobox', { name: 'domains.reports.fields.scope' });
    await user.click(scopeInput);

    const option = screen.getByText('domains.reports.scope.public');
    await user.click(option);

    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith(
        expect.arrayContaining([
          { field: 'name', op: IFilterOperator.LK, value: 'test' },
          { field: 'scope', op: IFilterOperator.EQ, value: 'PUBLIC' },
        ]),
      );
    });
  });

  it('handles paginated response when fetching maps', async () => {
    const mockPaginatedResponse = {
      data: [
        { id: 'map-1', name: 'Map 1' },
        { id: 'map-2', name: 'Map 2' },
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
    await act(async () => {
      render(
        <ReportsFilter
          onFiltersChange={mockOnFiltersChange}
          currentFilters={[]}
          showMapFilter={true}
        />,
      );
    });

    await waitFor(() => {
      expect(mockGetAll).toHaveBeenCalledWith('maps', {
        filters: [],
        page: 1,
        pageSize: 10,
        select: true,
      });
    });

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.reports.fields.map')).toBeInTheDocument();
    });

    const mapInput = screen.getByRole('combobox', { name: 'domains.reports.fields.map' });
    await user.click(mapInput);

    await waitFor(() => {
      expect(screen.getByText('Map 1')).toBeInTheDocument();
      expect(screen.getByText('Map 2')).toBeInTheDocument();
    });
  });
});
