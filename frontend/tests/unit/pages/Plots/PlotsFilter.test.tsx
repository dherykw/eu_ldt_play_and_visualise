// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlotsFilter from '../../../../src/pages/Plots/PlotsFilter';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';

describe('PlotsFilter Component', () => {
  const mockOnFiltersChange = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
  });

  it('renders without crashing', () => {
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('renders search field', () => {
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('shows filter panel when filter icon is clicked', () => {
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
  });

  it('displays type filter chip when applied', () => {
    const filters: IFilter[] = [
      { field: 'plot_type', op: IFilterOperator.EQ, value: 'BAR_DIAGRAM' },
    ];
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    expect(screen.getByTestId('applied-type-filter-box')).toBeInTheDocument();
    expect(screen.getByText('domains.plots.plotTypes.BAR_DIAGRAM')).toBeInTheDocument();
  });

  it('removes type filter when chip is removed', () => {
    const filters: IFilter[] = [{ field: 'plot_type', op: IFilterOperator.EQ, value: 'PIE_CHART' }];
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    const removeButton = screen.getByTestId('remove-applied-type-filter-box-button');
    fireEvent.click(removeButton);
    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('renders plot type select in filter panel', async () => {
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    await waitFor(() => {
      expect(screen.getByLabelText('domains.plots.fields.plotType')).toBeInTheDocument();
    });
  });

  it('disables apply button when no type is selected', async () => {
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('applies plot type filter when selecting from autocomplete', async () => {
    const user = userEvent.setup();
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      expect(screen.getByLabelText('domains.plots.fields.plotType')).toBeInTheDocument();
    });

    const typeInput = screen.getByRole('combobox', { name: 'domains.plots.fields.plotType' });
    await user.click(typeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.plots.plotTypes.HISTOGRAM')).toBeInTheDocument();
    });

    const option = screen.getByText('domains.plots.plotTypes.HISTOGRAM');
    await user.click(option);

    await waitFor(() => {
      expect(typeInput).toHaveValue('domains.plots.plotTypes.HISTOGRAM');
    });

    // Apply filters
    const applyButton = screen.getByRole('button', { name: 'common.apply' });
    expect(applyButton).not.toBeDisabled();
    await user.click(applyButton);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'plot_type', op: IFilterOperator.EQ, value: 'HISTOGRAM' },
      ]);
    });
  });

  it('resets plot type when reset button is clicked', async () => {
    const filters: IFilter[] = [{ field: 'plot_type', op: IFilterOperator.EQ, value: 'PIE_CHART' }];
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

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

  it('clears plot type when autocomplete is cleared', async () => {
    const user = userEvent.setup();
    const filters: IFilter[] = [{ field: 'plot_type', op: IFilterOperator.EQ, value: 'PIE_CHART' }];
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      const clearButton = screen.getByTitle('Clear');
      expect(clearButton).toBeInTheDocument();
    });

    const clearButton = screen.getByTitle('Clear');
    await user.click(clearButton);

    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('displays all plot type options in autocomplete', async () => {
    const user = userEvent.setup();
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    const typeInput = screen.getByRole('combobox', { name: 'domains.plots.fields.plotType' });
    await user.click(typeInput);

    await waitFor(() => {
      expect(screen.getByText('domains.plots.plotTypes.BAR_DIAGRAM')).toBeInTheDocument();
      expect(screen.getByText('domains.plots.plotTypes.PIE_CHART')).toBeInTheDocument();
      expect(screen.getByText('domains.plots.plotTypes.HISTOGRAM')).toBeInTheDocument();
      expect(screen.getByText('domains.plots.plotTypes.SCATTERPLOT')).toBeInTheDocument();
      expect(screen.getByText('domains.plots.plotTypes.TIME_SERIES_PLOT')).toBeInTheDocument();
    });
  });

  it('maintains selected value when reopening filter panel', async () => {
    const user = userEvent.setup();
    const filters: IFilter[] = [
      { field: 'plot_type', op: IFilterOperator.EQ, value: 'BAR_DIAGRAM' },
    ];
    render(<PlotsFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    await user.click(filterIcon);

    await waitFor(() => {
      const typeInput = screen.getByRole('combobox', { name: 'domains.plots.fields.plotType' });
      expect(typeInput).toHaveValue('domains.plots.plotTypes.BAR_DIAGRAM');
    });
  });
});
