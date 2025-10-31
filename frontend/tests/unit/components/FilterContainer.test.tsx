// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import FilterContainer from '../../../src/components/Filters/FilterContainer';
import { IFilter, IFilterOperator } from '../../../src/config/interfaces';

describe('FilterContainer Component', () => {
  it('renders children correctly', () => {
    render(
      <FilterContainer
        onRemoveAllFilters={() => {}}
        currentFilterValues={[]}
        onFiltersChange={() => {}}
      >
        <div>Child 1</div>
        <div>Child 2</div>
      </FilterContainer>,
    );

    expect(screen.getByText('Child 1')).toBeInTheDocument();
    expect(screen.getByText('Child 2')).toBeInTheDocument();
  });

  it('calls onRemoveAllFilters when the remove button is clicked', () => {
    const onRemoveAllFilters = jest.fn();
    render(
      <FilterContainer
        onRemoveAllFilters={onRemoveAllFilters}
        currentFilterValues={[]}
        onFiltersChange={() => {}}
      >
        <div>Child</div>
      </FilterContainer>,
    );

    const removeButton = screen.getByText('common.removeFilter');
    fireEvent.click(removeButton);
    expect(onRemoveAllFilters).toHaveBeenCalledTimes(1);
  });

  it('calls onFiltersChange with currentFilterValues on mount and update', () => {
    const onFiltersChange = jest.fn();
    const currentFilterValues: IFilter[] = [
      { field: 'filter1', op: IFilterOperator.LK, value: 'value1' },
    ];
    const { rerender } = render(
      <FilterContainer
        onRemoveAllFilters={() => {}}
        currentFilterValues={currentFilterValues}
        onFiltersChange={onFiltersChange}
      >
        <div>Child</div>
      </FilterContainer>,
    );

    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(onFiltersChange).toHaveBeenCalledWith(currentFilterValues);

    const newFilterValues: IFilter[] = [
      { field: 'filter1', op: IFilterOperator.LK, value: 'value2' },
    ];
    rerender(
      <FilterContainer
        onRemoveAllFilters={() => {}}
        currentFilterValues={newFilterValues}
        onFiltersChange={onFiltersChange}
      >
        <div>Child</div>
      </FilterContainer>,
    );

    expect(onFiltersChange).toHaveBeenCalledTimes(2);
    expect(onFiltersChange).toHaveBeenCalledWith(newFilterValues);
  });

  it('renders all data-testid attributes', () => {
    render(
      <FilterContainer
        onRemoveAllFilters={() => {}}
        currentFilterValues={[]}
        onFiltersChange={() => {}}
      >
        <div>Child</div>
      </FilterContainer>,
    );

    expect(screen.getByTestId('filter-container')).toBeInTheDocument();
    expect(screen.getByTestId('filter-container-children')).toBeInTheDocument();
    expect(screen.getByTestId('filter-container-remove-button')).toBeInTheDocument();
  });
});
