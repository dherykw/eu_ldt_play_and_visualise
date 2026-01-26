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
import { useApiService } from '../../context/ApiServiceContext';

interface DataLayersFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}

interface DataSourceOption {
  id: string;
  name: string;
}

const TYPE_FIELD_NAME = 'type';
const DATA_SOURCE_FIELD_NAME = 'datasource_id';
const DATA_LAYER_TYPES = ['BASE', 'STATIC', 'SCHEDULED', 'REAL_TIME'];

function DataLayersFilter({ onFiltersChange, currentFilters }: DataLayersFilterProps) {
  const { t } = useTranslation();
  const apiService = useApiService();
  const [dataSources, setDataSources] = useState<DataSourceOption[]>([]);
  const [tempType, setTempType] = useState<string>('');
  const [tempDataSource, setTempDataSource] = useState<string>('');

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
  const dataSourceFilter = currentFilters.find((filter) => filter.field === DATA_SOURCE_FIELD_NAME);
  const nameFilter = currentFilters.find((filter) => filter.field === 'name');

  useEffect(() => {
    const fetchDataSources = async () => {
      const response = await apiService.getAll<DataSourceOption>('dataSources');
      setDataSources(response ?? []);
    };
    void fetchDataSources();
  }, [apiService]);

  useEffect(() => {
    if (showFiltersPanel) {
      setTempType(getFilterValue(TYPE_FIELD_NAME));
      setTempDataSource(getFilterValue(DATA_SOURCE_FIELD_NAME));
    }
  }, [showFiltersPanel, getFilterValue]);

  const handleReset = () => {
    setTempType('');
    setTempDataSource('');
  };

  const handleApply = () => {
    handleApplyFilters([
      { name: TYPE_FIELD_NAME, value: tempType },
      { name: DATA_SOURCE_FIELD_NAME, value: tempDataSource },
    ]);
  };

  const handleTypeChange = (newValue: string | null) => {
    setTempType(newValue ?? '');
  };

  const handleDataSourceChange = (newValue: DataSourceOption | null) => {
    setTempDataSource(newValue?.id ?? '');
  };

  const getTypeLabel = (option: string) => t(`domains.dataLayers.dataLayerTypes.${option}`);
  const isTypeEqual = (option: string, value: string) => option === value;
  const getDataSourceLabel = (option: DataSourceOption) => option.name;
  const isDataSourceEqual = (option: DataSourceOption, value: DataSourceOption | null) =>
    option.id === value?.id;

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
          label={t('domains.dataLayers.fields.type')}
          value={t(`domains.dataLayers.dataLayerTypes.${typeFilter.value as string}`)}
          onRemove={() => handleRemoveFilter(TYPE_FIELD_NAME)}
          testId="applied-type-filter-box"
        />
      )}

      {dataSourceFilter && (
        <AppliedFilterChip
          label={t('domains.dataLayers.fields.dataSource')}
          value={
            dataSources.find((ds) => ds.id === dataSourceFilter.value)?.name ??
            (dataSourceFilter.value as string)
          }
          onRemove={() => handleRemoveFilter(DATA_SOURCE_FIELD_NAME)}
          testId="applied-datasource-filter-box"
        />
      )}

      <FilterPanel open={showFiltersPanel} onClose={handleCloseFiltersPanel}>
        <FilterPanelContent>
          <FilterAutocomplete
            value={tempType || null}
            onChange={handleTypeChange}
            options={DATA_LAYER_TYPES}
            getOptionLabel={getTypeLabel}
            label={t('domains.dataLayers.fields.type')}
            isOptionEqualToValue={isTypeEqual}
          />

          <FilterAutocomplete
            value={dataSources.find((ds) => ds.id === tempDataSource) ?? null}
            onChange={handleDataSourceChange}
            options={dataSources}
            getOptionLabel={getDataSourceLabel}
            label={t('domains.dataLayers.fields.dataSource')}
            isOptionEqualToValue={isDataSourceEqual}
          />
        </FilterPanelContent>

        <FilterPanelActions
          onReset={handleReset}
          onApply={handleApply}
          disabled={!tempType && !tempDataSource}
        />
      </FilterPanel>
    </Box>
  );
}

export default DataLayersFilter;
