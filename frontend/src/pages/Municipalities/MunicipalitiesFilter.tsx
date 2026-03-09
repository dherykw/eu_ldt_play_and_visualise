// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import AppliedFilterChip from '../../components/Filters/AppliedFilterChip';
import FilterPanel from '../../components/Filters/FilterPanel';
import FilterPanelActions from '../../components/Filters/FilterPanelActions';
import FilterPanelContent from '../../components/Filters/FilterPanelContent';
import FilterSection from '../../components/Filters/FilterSection';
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
    <FilterSection
      onRemoveAllFilters={handleRemoveAllFilters}
      currentFilters={currentFilters}
      nameFilterValue={nameFilter?.value as string | undefined}
      onSearchChange={handleSearchChange}
      onFilterIconClick={handleToggleFiltersPanel}
    >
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
            placeholder={t('common.search')}
            variant="outlined"
            slotProps={{
              inputLabel: { shrink: true },
            }}
            sx={{
              height: '48px',
              backgroundColor: '#fff',
              '& .MuiInputBase-root': {
                backgroundColor: '#fff',
                color: '#21272A',
                height: '48px',
              },
              '& .MuiInputBase-input': {
                color: '#21272A',
              },
              '& .MuiInputBase-input::placeholder': {
                color: '#21272A',
                opacity: 1,
              },
              '& .MuiSvgIcon-root': {
                color: '#21272A',
              },
              '& .MuiInputLabel-root': {
                color: '#3F484A',
              },
              '& .MuiInputLabel-root.Mui-focused': {
                color: '#3F484A',
              },
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#21272A',
              },
              '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: '#21272A',
              },
              '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: '#21272A',
              },
            }}
          />
        </FilterPanelContent>

        <FilterPanelActions onReset={handleReset} onApply={handleApply} disabled={!tempRegion} />
      </FilterPanel>
    </FilterSection>
  );
}

export default MunicipalitiesFilter;
