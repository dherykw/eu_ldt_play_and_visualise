// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import { ReactNode } from 'react';
import { IFilter } from '../../config/interfaces';
import FilterContainer from './FilterContainer';
import SearchFilterField from './SearchFilterField';

interface FilterSectionProps {
  readonly onRemoveAllFilters: () => void;
  readonly currentFilters: IFilter[];
  readonly nameFilterValue: string | undefined;
  readonly onSearchChange: (value: string) => void;
  readonly onFilterIconClick?: () => void;
  readonly children: ReactNode;
}

function FilterSection({
  onRemoveAllFilters,
  currentFilters,
  nameFilterValue,
  onSearchChange,
  onFilterIconClick,
  children,
}: FilterSectionProps) {
  return (
    <Box
      sx={{ padding: '0px 20px 20px 0px', position: 'relative' }}
      data-testid="filters-container"
    >
      <FilterContainer onRemoveAllFilters={onRemoveAllFilters} currentFilterValues={currentFilters}>
        <SearchFilterField
          value={nameFilterValue}
          onChange={onSearchChange}
          onFilterIconClick={onFilterIconClick}
        />
      </FilterContainer>
      {children}
    </Box>
  );
}

export default FilterSection;
