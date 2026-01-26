// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import FilterAutocomplete from '../../components/Filters/FilterAutocomplete';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FilterContainer from '../../components/Filters/FilterContainer';
import SearchFilterField from '../../components/Filters/SearchFilterField';
import FilterPanel from '../../components/Filters/FilterPanel';
import AppliedFilterChip from '../../components/Filters/AppliedFilterChip';
import FilterPanelActions from '../../components/Filters/FilterPanelActions';
import FilterPanelContent from '../../components/Filters/FilterPanelContent';
import { useFilterPanel } from '../../components/Filters/useFilterPanel';
import { IFilter } from '../../config/interfaces';

interface PlotsFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}

const TYPE_FIELD_NAME = 'plot_type';
const PLOT_TYPES = ['BAR_DIAGRAM', 'PIE_CHART', 'HISTOGRAM', 'SCATTERPLOT', 'TIME_SERIES_PLOT'];

function PlotsFilter({ onFiltersChange, currentFilters }: PlotsFilterProps) {
  const { t } = useTranslation();
  const [tempType, setTempType] = useState<string>('');

  const {
    showFiltersPanel,
    handleToggleFiltersPanel,
    handleCloseFiltersPanel,
    handleSearchChange,
    handleApplyFilters,
    handleRemoveAllFilters,
    handleRemoveFilter,
    getFilterValue,
  } = useFilterPanel({ currentFilters, onFiltersChange });

  const typeFilter = currentFilters.find((filter) => filter.field === TYPE_FIELD_NAME);
  const nameFilter = currentFilters.find((filter) => filter.field === 'name');

  useEffect(() => {
    if (showFiltersPanel) {
      setTempType(getFilterValue(TYPE_FIELD_NAME));
    }
  }, [showFiltersPanel, getFilterValue]);

  const handleReset = () => setTempType('');
  const handleApply = () => handleApplyFilters([{ name: TYPE_FIELD_NAME, value: tempType }]);
  const handleTypeChange = (newValue: string | null) => {
    setTempType(newValue ?? '');
  };
  const getTypeLabel = (option: string) => t(`domains.plots.plotTypes.${option}`);
  const isTypeEqual = (option: string, value: string) => option === value;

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

      {typeFilter && (
        <AppliedFilterChip
          label={t('domains.plots.fields.plotType')}
          value={t(`domains.plots.plotTypes.${typeFilter.value as string}`)}
          onRemove={() => handleRemoveFilter(TYPE_FIELD_NAME)}
          testId="applied-type-filter-box"
        />
      )}

      <FilterPanel open={showFiltersPanel} onClose={handleCloseFiltersPanel}>
        <FilterPanelContent>
          <FilterAutocomplete
            value={tempType || null}
            onChange={handleTypeChange}
            options={PLOT_TYPES}
            getOptionLabel={getTypeLabel}
            label={t('domains.plots.fields.plotType')}
            isOptionEqualToValue={isTypeEqual}
          />
        </FilterPanelContent>

        <FilterPanelActions onReset={handleReset} onApply={handleApply} disabled={!tempType} />
      </FilterPanel>
    </Box>
  );
}

export default PlotsFilter;
