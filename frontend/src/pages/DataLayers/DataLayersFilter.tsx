// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import FilterAutocomplete from '../../components/Filters/FilterAutocomplete';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FilterSection from '../../components/Filters/FilterSection';
import FilterPanel from '../../components/Filters/FilterPanel';
import AppliedFilterChip from '../../components/Filters/AppliedFilterChip';
import FilterPanelActions from '../../components/Filters/FilterPanelActions';
import FilterPanelContent from '../../components/Filters/FilterPanelContent';
import { useFilterPanel } from '../../components/Filters/useFilterPanel';
import { IFilter } from '../../config/interfaces';
import useServerAutocomplete from '../../hooks/useServerAutocomplete';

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
  const {
    options: dataSources,
    loading: loadingDataSources,
    search: searchDataSources,
  } = useServerAutocomplete<DataSourceOption>({
    resourceName: 'dataSources',
    pageSize: 10,
  });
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
    <FilterSection
      onRemoveAllFilters={handleRemoveAllFilters}
      currentFilters={currentFilters}
      nameFilterValue={nameFilter?.value as string | undefined}
      onSearchChange={handleSearchChange}
      onFilterIconClick={handleToggleFiltersPanel}
    >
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
            onInputChange={searchDataSources}
            loading={loadingDataSources}
          />
        </FilterPanelContent>

        <FilterPanelActions
          onReset={handleReset}
          onApply={handleApply}
          disabled={!tempType && !tempDataSource}
        />
      </FilterPanel>
    </FilterSection>
  );
}

export default DataLayersFilter;
