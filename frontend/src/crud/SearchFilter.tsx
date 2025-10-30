// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { Box } from '@mui/material';
import { useCallback } from 'react';
import FilterContainer from '../components/Filters/FilterContainer';
import SearchFilterField from '../components/Filters/SearchFilterField';
import { IFilter, IFilterOperator } from '../config/interfaces';

interface SearchFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}

const SEARCH_FIELD_NAME = 'name';

function SearchFilter({ onFiltersChange, currentFilters }: SearchFilterProps) {
  const handleSearchChange = useCallback(
    (value: string): void => {
      const newFilters = currentFilters.filter((filter) => filter.field !== SEARCH_FIELD_NAME);
      if (value) {
        newFilters.push({ field: SEARCH_FIELD_NAME, op: IFilterOperator.LK, value });
      }
      onFiltersChange(newFilters);
    },
    [currentFilters, onFiltersChange],
  );

  const handleRemoveAllFilters = useCallback((): void => {
    onFiltersChange([]);
  }, [onFiltersChange]);

  const nameFilter = currentFilters.find((filter) => filter.field === SEARCH_FIELD_NAME);

  return (
    <Box sx={{ padding: '20px 20px 20px 0px' }} data-testid="filters-container">
      <FilterContainer
        onRemoveAllFilters={handleRemoveAllFilters}
        currentFilterValues={currentFilters}
        onFiltersChange={onFiltersChange}
      >
        <SearchFilterField
          value={nameFilter?.value as string | undefined}
          onChange={handleSearchChange}
        />
      </FilterContainer>
    </Box>
  );
}

export default SearchFilter;
