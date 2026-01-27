// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen } from '@testing-library/react';
import FilterSection from '../../../../src/components/Filters/FilterSection';
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';

describe('FilterSection', () => {
  const mockOnRemoveAllFilters = jest.fn();
  const mockOnSearchChange = jest.fn();
  const mockOnFilterIconClick = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render the filter section container', () => {
    render(
      <FilterSection
        onRemoveAllFilters={mockOnRemoveAllFilters}
        currentFilters={[]}
        nameFilterValue={undefined}
        onSearchChange={mockOnSearchChange}
        onFilterIconClick={mockOnFilterIconClick}
      >
        <div>Filter content</div>
      </FilterSection>,
    );
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });

  it('should render children inside the section', () => {
    render(
      <FilterSection
        onRemoveAllFilters={mockOnRemoveAllFilters}
        currentFilters={[]}
        nameFilterValue={undefined}
        onSearchChange={mockOnSearchChange}
        onFilterIconClick={mockOnFilterIconClick}
      >
        <div>Filter content</div>
      </FilterSection>,
    );
    expect(screen.getByText('Filter content')).toBeInTheDocument();
  });

  it('should render SearchFilterField component', () => {
    render(
      <FilterSection
        onRemoveAllFilters={mockOnRemoveAllFilters}
        currentFilters={[]}
        nameFilterValue="test search"
        onSearchChange={mockOnSearchChange}
        onFilterIconClick={mockOnFilterIconClick}
      >
        <div>Filter content</div>
      </FilterSection>,
    );
    const searchInput = screen.getByTestId('search-filter-input');
    expect(searchInput).toBeInTheDocument();
  });

  it('should render FilterContainer with correct filters', () => {
    const filters: IFilter[] = [
      { field: 'name', op: IFilterOperator.LK, value: 'test' },
      { field: 'type', op: IFilterOperator.EQ, value: 'BASE' },
    ];
    render(
      <FilterSection
        onRemoveAllFilters={mockOnRemoveAllFilters}
        currentFilters={filters}
        nameFilterValue={undefined}
        onSearchChange={mockOnSearchChange}
        onFilterIconClick={mockOnFilterIconClick}
      >
        <div>Filter content</div>
      </FilterSection>,
    );
    expect(screen.getByTestId('filters-container')).toBeInTheDocument();
  });
});
