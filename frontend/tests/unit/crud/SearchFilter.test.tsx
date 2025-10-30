// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { IFilter, IFilterOperator } from '../../../src/config/interfaces';
import SearchFilter from '../../../src/crud/SearchFilter';

describe('SearchFilter', () => {
  const mockOnFiltersChange = jest.fn();
  const currentFilters: IFilter[] = [];

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
  });

  it('renders SearchFilterField and handles search change', () => {
    render(<SearchFilter onFiltersChange={mockOnFiltersChange} currentFilters={currentFilters} />);

    const searchInput = screen.getByRole('textbox');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'name', op: IFilterOperator.LK, value: 'test' },
    ]);
  });

  it('removes search filter when value is empty', () => {
    const filtersWithSearch: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'existing' },
    ];
    render(
      <SearchFilter onFiltersChange={mockOnFiltersChange} currentFilters={filtersWithSearch} />,
    );

    const searchInput = screen.getByRole('textbox');
    fireEvent.change(searchInput, { target: { value: '' } });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
  });

  it('retains other filters when search filter changes', () => {
    const initialFilters: IFilter[] = [
      { field: 'status', op: IFilterOperator.EQ, value: 'active' },
      { field: 'name', op: IFilterOperator.LK, value: 'oldName' },
    ];
    render(<SearchFilter onFiltersChange={mockOnFiltersChange} currentFilters={initialFilters} />);

    const searchInput = screen.getByRole('textbox');
    fireEvent.change(searchInput, { target: { value: 'newName' } });

    expect(mockOnFiltersChange).toHaveBeenCalledWith([
      { field: 'status', op: IFilterOperator.EQ, value: 'active' },
      { field: 'name', op: IFilterOperator.LK, value: 'newName' },
    ]);
  });

  it('handles remove all filters', () => {
    const filtersWithSearch: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'existing' },
    ];
    render(
      <SearchFilter onFiltersChange={mockOnFiltersChange} currentFilters={filtersWithSearch} />,
    );

    const removeAllButton = screen.getByTestId('filter-container-remove-button');
    fireEvent.click(removeAllButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith([]);
  });

  it('displays current search filter value', () => {
    const filtersWithSearch: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'initialValue' },
    ];
    render(
      <SearchFilter onFiltersChange={mockOnFiltersChange} currentFilters={filtersWithSearch} />,
    );

    const searchInput = screen.getByDisplayValue('initialValue');
    expect(searchInput).toBeInTheDocument();
  });
});
