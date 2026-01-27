// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { fireEvent, render, screen } from '@testing-library/react';
import FilterContainer from '../../../src/components/Filters/FilterContainer';
import { IFilter, IFilterOperator } from '../../../src/config/interfaces';

describe('FilterContainer Component', () => {
  it('renders children correctly', () => {
    render(
      <FilterContainer onRemoveAllFilters={() => {}} currentFilterValues={[]}>
        <div>Child 1</div>
        <div>Child 2</div>
      </FilterContainer>,
    );

    expect(screen.getByText('Child 1')).toBeInTheDocument();
    expect(screen.getByText('Child 2')).toBeInTheDocument();
  });

  it('calls onRemoveAllFilters when the remove button is clicked', () => {
    const onRemoveAllFilters = jest.fn();
    const currentFilterValues: IFilter[] = [
      { field: 'filter1', op: IFilterOperator.LK, value: 'value1' },
    ];
    render(
      <FilterContainer
        onRemoveAllFilters={onRemoveAllFilters}
        currentFilterValues={currentFilterValues}
      >
        <div>Child</div>
      </FilterContainer>,
    );

    const removeButton = screen.getByText('common.removeFilter');
    fireEvent.click(removeButton);
    expect(onRemoveAllFilters).toHaveBeenCalledTimes(1);
  });

  it('shows clear button when filters exist', () => {
    const currentFilterValues: IFilter[] = [
      { field: 'filter1', op: IFilterOperator.LK, value: 'value1' },
    ];
    render(
      <FilterContainer onRemoveAllFilters={() => {}} currentFilterValues={currentFilterValues}>
        <div>Child</div>
      </FilterContainer>,
    );

    expect(screen.getByTestId('filter-container-remove-button')).toBeInTheDocument();
  });

  it('hides clear button when no filters exist', () => {
    render(
      <FilterContainer onRemoveAllFilters={() => {}} currentFilterValues={[]}>
        <div>Child</div>
      </FilterContainer>,
    );

    expect(screen.queryByTestId('filter-container-remove-button')).not.toBeInTheDocument();
  });

  it('shows clear button when showClearButton prop is true', () => {
    render(
      <FilterContainer
        onRemoveAllFilters={() => {}}
        currentFilterValues={[]}
        showClearButton={true}
      >
        <div>Child</div>
      </FilterContainer>,
    );

    expect(screen.getByTestId('filter-container-remove-button')).toBeInTheDocument();
  });

  it('renders all data-testid attributes when filters exist', () => {
    const currentFilterValues: IFilter[] = [
      { field: 'filter1', op: IFilterOperator.LK, value: 'value1' },
    ];
    render(
      <FilterContainer onRemoveAllFilters={() => {}} currentFilterValues={currentFilterValues}>
        <div>Child</div>
      </FilterContainer>,
    );

    expect(screen.getByTestId('filter-container')).toBeInTheDocument();
    expect(screen.getByTestId('filter-container-children')).toBeInTheDocument();
    expect(screen.getByTestId('filter-container-remove-button')).toBeInTheDocument();
  });
});
