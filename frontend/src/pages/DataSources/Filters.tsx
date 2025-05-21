import { useState, useCallback, useEffect } from 'react';
import { Box } from '@mui/material';
import FilterContainer from '../../components/Filters/FilterContainer';
import SearchFilterField from '../../components/Filters/SearchFilterField';

export interface FilterFields {
  q?: string;
}

interface FiltersProps {
  onFiltersChange: (filters: FilterFields) => void;
}

function Filters({ onFiltersChange }: FiltersProps) {
  const [filters, setFilters] = useState<FilterFields>({});

  const handleSearchChange = useCallback((name: string, value: unknown): void => {
    setFilters((prevFilters: FilterFields): FilterFields => {
      const updatedFilters = {
        ...prevFilters,
        [name]: value,
      };
      return updatedFilters;
    });
  }, []);

  const handleRemoveAllFilters = useCallback((): void => {
    setFilters({});
  }, []);

  useEffect(() => {
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  return (
    <Box p={2} data-testid="filters-container">
      <FilterContainer<FilterFields>
        onRemoveAllFilters={handleRemoveAllFilters}
        currentFilterValues={filters}
        onFiltersChange={onFiltersChange}
      >
        <SearchFilterField name="q" value={filters.q} onChange={handleSearchChange} />
      </FilterContainer>
    </Box>
  );
}

export default Filters;
