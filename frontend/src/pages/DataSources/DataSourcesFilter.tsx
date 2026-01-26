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
import { SourceType, SecurityType } from '../../config/config.const';

interface DataSourcesFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}

const SOURCE_TYPE_FIELD_NAME = 'sourceConfiguration.source_type_id';
const SECURITY_TYPE_FIELD_NAME = 'securityConfiguration.security_type_id';

function DataSourcesFilter({ onFiltersChange, currentFilters }: DataSourcesFilterProps) {
  const { t } = useTranslation();
  const [tempSourceType, setTempSourceType] = useState<string>('');
  const [tempSecurityType, setTempSecurityType] = useState<string>('');

  const sourceTypes = Object.values(SourceType);
  const securityTypes = Object.values(SecurityType);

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

  const sourceTypeFilter = currentFilters.find((filter) => filter.field === SOURCE_TYPE_FIELD_NAME);
  const securityTypeFilter = currentFilters.find(
    (filter) => filter.field === SECURITY_TYPE_FIELD_NAME,
  );
  const nameFilter = currentFilters.find((filter) => filter.field === 'name');

  useEffect(() => {
    if (showFiltersPanel) {
      setTempSourceType(getFilterValue(SOURCE_TYPE_FIELD_NAME));
      setTempSecurityType(getFilterValue(SECURITY_TYPE_FIELD_NAME));
    }
  }, [showFiltersPanel, getFilterValue]);

  const handleReset = () => {
    setTempSourceType('');
    setTempSecurityType('');
  };

  const handleApply = () => {
    handleApplyFilters([
      { name: SOURCE_TYPE_FIELD_NAME, value: tempSourceType },
      { name: SECURITY_TYPE_FIELD_NAME, value: tempSecurityType },
    ]);
  };

  const handleSourceTypeChange = (newValue: string | null) => {
    setTempSourceType(newValue ?? '');
  };

  const handleSecurityTypeChange = (newValue: string | null) => {
    setTempSecurityType(newValue ?? '');
  };

  const getSourceTypeLabel = (option: string) => t(`domains.dataSources.sourceType.${option}`);
  const isSourceTypeEqual = (option: string, value: string) => option === value;
  const getSecurityTypeLabel = (option: string) => t(`domains.dataSources.securityType.${option}`);
  const isSecurityTypeEqual = (option: string, value: string) => option === value;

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

      {sourceTypeFilter && (
        <AppliedFilterChip
          label={t('domains.dataSources.fields.sourceConfiguration.type')}
          value={t(`domains.dataSources.sourceType.${sourceTypeFilter.value as string}`)}
          onRemove={() => handleRemoveFilter(SOURCE_TYPE_FIELD_NAME)}
          testId="applied-source-type-filter-box"
        />
      )}

      {securityTypeFilter && (
        <AppliedFilterChip
          label={t('domains.dataSources.fields.securityConfiguration.type')}
          value={t(`domains.dataSources.securityType.${securityTypeFilter.value as string}`)}
          onRemove={() => handleRemoveFilter(SECURITY_TYPE_FIELD_NAME)}
          testId="applied-security-type-filter-box"
        />
      )}

      <FilterPanel open={showFiltersPanel} onClose={handleCloseFiltersPanel}>
        <FilterPanelContent>
          <FilterAutocomplete
            value={tempSourceType || null}
            onChange={handleSourceTypeChange}
            options={sourceTypes}
            getOptionLabel={getSourceTypeLabel}
            label={t('domains.dataSources.fields.sourceConfiguration.type')}
            isOptionEqualToValue={isSourceTypeEqual}
          />

          <FilterAutocomplete
            value={tempSecurityType || null}
            onChange={handleSecurityTypeChange}
            options={securityTypes}
            getOptionLabel={getSecurityTypeLabel}
            label={t('domains.dataSources.fields.securityConfiguration.type')}
            isOptionEqualToValue={isSecurityTypeEqual}
          />
        </FilterPanelContent>

        <FilterPanelActions
          onReset={handleReset}
          onApply={handleApply}
          disabled={!tempSourceType && !tempSecurityType}
        />
      </FilterPanel>
    </Box>
  );
}

export default DataSourcesFilter;
