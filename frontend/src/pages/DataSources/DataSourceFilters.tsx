import { useCallback } from 'react';
import { Box } from '@mui/material';
import FilterContainer from '../../components/Filters/FilterContainer';
import SearchFilterField from '../../components/Filters/SearchFilterField';
import { IFilter, IFilterOperator } from '../../config/interfaces';

const SEARCH_FIELD_NAME = 'name';

interface DataSourceFiltersProps {
  onFiltersChange: (filters: IFilter[]) => void;
  currentFilters: IFilter[];
}

function DataSourceFilters({ onFiltersChange, currentFilters }: DataSourceFiltersProps) {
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
    <Box p={2} data-testid="filters-container">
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

export default DataSourceFilters;
