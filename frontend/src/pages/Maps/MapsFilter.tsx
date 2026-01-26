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
import { IFilter, IFilterOperator } from '../../config/interfaces';
import { useApiService } from '../../context/ApiServiceContext';
import { DataLayerModel } from '../../models/dataLayers.model';

interface MapsFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
}

const SCOPE_FIELD_NAME = 'scope_type';
const STYLE_FIELD_NAME = 'style_url';
const MAP_SCOPES = ['PRIVATE', 'RESTRICTED', 'PUBLIC'];

function MapsFilter({ onFiltersChange, currentFilters }: MapsFilterProps) {
  const { t } = useTranslation();
  const apiService = useApiService();
  const [tempScope, setTempScope] = useState<string>('');
  const [tempStyle, setTempStyle] = useState<string>('');
  const [dataLayers, setDataLayers] = useState<DataLayerModel[]>([]);
  const [dataLayersMap, setDataLayersMap] = useState<Record<string, string>>({});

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

  const scopeFilter = currentFilters.find((filter) => filter.field === SCOPE_FIELD_NAME);
  const styleFilter = currentFilters.find((filter) => filter.field === STYLE_FIELD_NAME);
  const nameFilter = currentFilters.find((filter) => filter.field === 'name');

  useEffect(() => {
    const fetchDataLayers = async () => {
      const response = await apiService.getAll<DataLayerModel>('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
      setDataLayers(response || []);
      const map: Record<string, string> = {};
      response?.forEach((dl) => {
        map[dl.id] = dl.name;
      });
      setDataLayersMap(map);
    };
    void fetchDataLayers();
  }, [apiService]);

  useEffect(() => {
    if (showFiltersPanel) {
      setTempScope(getFilterValue(SCOPE_FIELD_NAME));
      setTempStyle(getFilterValue(STYLE_FIELD_NAME));
    }
  }, [showFiltersPanel, getFilterValue]);

  const handleReset = () => {
    setTempScope('');
    setTempStyle('');
  };

  const handleApply = () => {
    handleApplyFilters([
      { name: SCOPE_FIELD_NAME, value: tempScope },
      { name: STYLE_FIELD_NAME, value: tempStyle },
    ]);
  };

  const handleScopeChange = (newValue: string | null) => {
    setTempScope(newValue ?? '');
  };

  const handleStyleChange = (newValue: DataLayerModel | null) => {
    setTempStyle(newValue?.id ?? '');
  };

  const getScopeLabel = (option: string) => t(`domains.maps.scopeTypes.${option}`);
  const isScopeEqual = (option: string, value: string) => option === value;
  const getStyleLabel = (option: DataLayerModel) => option.name;
  const isStyleEqual = (option: DataLayerModel, value: DataLayerModel | null) =>
    option.id === value?.id;

  const getStyleFilterValue = (styleValue: string) => {
    const mappedValue = dataLayersMap[styleValue];
    if (mappedValue) {
      return mappedValue;
    }
    return styleValue;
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

      {scopeFilter && (
        <AppliedFilterChip
          label={t('domains.maps.fields.scope')}
          value={t(`domains.maps.scopeTypes.${(scopeFilter.value as string).toUpperCase()}`)}
          onRemove={() => handleRemoveFilter(SCOPE_FIELD_NAME)}
          testId="applied-scope-filter-box"
        />
      )}

      {styleFilter && (
        <AppliedFilterChip
          label={t('domains.maps.fields.style')}
          value={getStyleFilterValue(styleFilter.value as string)}
          onRemove={() => handleRemoveFilter(STYLE_FIELD_NAME)}
          testId="applied-style-filter-box"
        />
      )}

      <FilterPanel open={showFiltersPanel} onClose={handleCloseFiltersPanel}>
        <FilterPanelContent>
          <FilterAutocomplete
            value={tempScope || null}
            onChange={handleScopeChange}
            options={MAP_SCOPES}
            getOptionLabel={getScopeLabel}
            label={t('domains.maps.fields.scope')}
            isOptionEqualToValue={isScopeEqual}
          />

          <FilterAutocomplete
            value={dataLayers.find((dl) => dl.id === tempStyle) ?? null}
            onChange={handleStyleChange}
            options={dataLayers}
            getOptionLabel={getStyleLabel}
            label={t('domains.maps.fields.style')}
            isOptionEqualToValue={isStyleEqual}
          />
        </FilterPanelContent>

        <FilterPanelActions
          onReset={handleReset}
          onApply={handleApply}
          disabled={!tempScope && !tempStyle}
        />
      </FilterPanel>
    </Box>
  );
}

export default MapsFilter;
