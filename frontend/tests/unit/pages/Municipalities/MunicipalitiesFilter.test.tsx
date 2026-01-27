// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import MunicipalitiesFilter from '../../../../src/pages/Municipalities/MunicipalitiesFilter';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';

describe('MunicipalitiesFilter Component', () => {
  const mockOnFiltersChange = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
  });

  it('renders without crashing', () => {
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('renders search field', () => {
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    expect(screen.getByPlaceholderText('common.search')).toBeInTheDocument();
  });

  it('shows filter panel when filter icon is clicked', () => {
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
  });

  it('displays region filter chip when applied', () => {
    const filters: IFilter[] = [{ field: 'region', op: IFilterOperator.LK, value: 'Catalunya' }];
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    expect(screen.getByTestId('applied-region-filter-box')).toBeInTheDocument();
    expect(screen.getByText('Catalunya')).toBeInTheDocument();
  });

  it('removes region filter when chip is removed', () => {
    const filters: IFilter[] = [{ field: 'region', op: IFilterOperator.LK, value: 'Catalunya' }];
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);
    const removeButton = screen.getByTestId('remove-applied-region-filter-box-button');
    fireEvent.click(removeButton);
    expect(mockOnFiltersChange).toHaveBeenCalled();
  });

  it('renders region input field in filter panel', async () => {
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    await waitFor(() => {
      expect(screen.getByLabelText('domains.municipalities.fields.region')).toBeInTheDocument();
    });
  });

  it('disables apply button when no region value is entered', async () => {
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).toBeDisabled();
    });
  });

  it('enables apply button when region value is entered', async () => {
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    const regionInput = screen.getByLabelText('domains.municipalities.fields.region');
    fireEvent.change(regionInput, { target: { value: 'Test Region' } });
    await waitFor(() => {
      const applyButton = screen.getByText('common.apply').closest('button');
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('applies region filter when apply button is clicked', async () => {
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={[]} />);
    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);
    const regionInput = screen.getByLabelText('domains.municipalities.fields.region');
    fireEvent.change(regionInput, { target: { value: 'Galicia' } });

    const applyButton = screen.getByText('common.apply').closest('button');
    fireEvent.click(applyButton!);

    await waitFor(() => {
      expect(mockOnFiltersChange).toHaveBeenCalledWith([
        { field: 'region', op: IFilterOperator.LK, value: 'Galicia' },
      ]);
    });
  });

  it('resets region value when reset button is clicked', async () => {
    const filters: IFilter[] = [{ field: 'region', op: IFilterOperator.LK, value: 'Valencia' }];
    render(<MunicipalitiesFilter onFiltersChange={mockOnFiltersChange} currentFilters={filters} />);

    const filterIcon = screen.getByRole('button', { name: 'filter icon' });
    fireEvent.click(filterIcon);

    await waitFor(() => {
      const regionInput = screen.getByLabelText('domains.municipalities.fields.region');
      expect(regionInput).toHaveValue('Valencia');
    });

    const resetButton = screen.getByText('common.reset');
    fireEvent.click(resetButton);

    await waitFor(() => {
      const regionInput = screen.getByLabelText('domains.municipalities.fields.region');
      expect(regionInput).toHaveValue('');
    });
  });
});
