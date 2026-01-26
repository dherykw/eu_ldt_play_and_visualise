// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FilterContainer from '../../components/Filters/FilterContainer';
import SearchFilterField from '../../components/Filters/SearchFilterField';
import FilterPanel from '../../components/Filters/FilterPanel';
import AppliedFilterChip from '../../components/Filters/AppliedFilterChip';
import FilterPanelActions from '../../components/Filters/FilterPanelActions';
import FilterPanelContent from '../../components/Filters/FilterPanelContent';
import { useFilterPanel } from '../../components/Filters/useFilterPanel';
import { IFilter, IFilterOperator } from '../../config/interfaces';

interface MunicipalitiesFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}

const REGION_FIELD_NAME = 'region';

function MunicipalitiesFilter({ onFiltersChange, currentFilters }: MunicipalitiesFilterProps) {
  const { t } = useTranslation();
  const [tempRegion, setTempRegion] = useState<string>('');

  const {
    showFiltersPanel,
    handleToggleFiltersPanel,
    handleCloseFiltersPanel,
    handleSearchChange,
    handleApplyFilters,
    handleRemoveAllFilters,
    handleRemoveFilter,
    getFilterValue,
  } = useFilterPanel({
    currentFilters,
    onFiltersChange,
  });

  const regionFilter = currentFilters.find((filter) => filter.field === REGION_FIELD_NAME);
  const nameFilter = currentFilters.find((filter) => filter.field === 'name');

  useEffect(() => {
    if (showFiltersPanel) {
      setTempRegion(getFilterValue(REGION_FIELD_NAME));
    }
  }, [showFiltersPanel, getFilterValue]);

  const handleReset = () => {
    setTempRegion('');
  };

  const handleApply = () => {
    handleApplyFilters([
      { name: REGION_FIELD_NAME, value: tempRegion, operator: IFilterOperator.LK },
    ]);
  };

  return (
    <Box
      sx={{ padding: '20px 20px 20px 0px', position: 'relative' }}
      data-testid="filters-container"
    >
      <FilterContainer
        onRemoveAllFilters={handleRemoveAllFilters}
        currentFilterValues={currentFilters}
      >
        <SearchFilterField
          value={nameFilter?.value as string | undefined}
          onChange={handleSearchChange}
          onFilterIconClick={handleToggleFiltersPanel}
        />
      </FilterContainer>

      {regionFilter && (
        <AppliedFilterChip
          label={t('domains.municipalities.fields.region')}
          value={regionFilter.value as string}
          onRemove={() => handleRemoveFilter(REGION_FIELD_NAME)}
          testId="applied-region-filter-box"
        />
      )}

      <FilterPanel open={showFiltersPanel} onClose={handleCloseFiltersPanel}>
        <FilterPanelContent>
          <TextField
            fullWidth
            label={t('domains.municipalities.fields.region')}
            value={tempRegion}
            onChange={(e) => setTempRegion(e.target.value)}
            placeholder={t('domains.municipalities.fields.region')}
          />
        </FilterPanelContent>

        <FilterPanelActions onReset={handleReset} onApply={handleApply} disabled={!tempRegion} />
      </FilterPanel>
    </Box>
  );
}

export default MunicipalitiesFilter;
