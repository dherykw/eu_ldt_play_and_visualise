// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import AppliedFilterChip from '../../components/Filters/AppliedFilterChip';
import FilterAutocomplete from '../../components/Filters/FilterAutocomplete';
import FilterPanel from '../../components/Filters/FilterPanel';
import FilterPanelActions from '../../components/Filters/FilterPanelActions';
import FilterPanelContent from '../../components/Filters/FilterPanelContent';
import FilterSection from '../../components/Filters/FilterSection';
import { useFilterPanel } from '../../components/Filters/useFilterPanel';
import { IFilter, IFilterOperator } from '../../config/interfaces';
import { ACCESS_PERMISSIONS } from '../../config/routes.const';
import { useActiveSession } from '../../context/ActiveSessionContext';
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
  const { user } = useActiveSession();
  const apiService = useApiService();
  const canFilter = [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN].some((role) =>
    user?.roles?.includes(role),
  );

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
      const dataLayersArray =
        response && typeof response === 'object' && 'data' in response
          ? response.data
          : response || [];
      setDataLayers(dataLayersArray);
      const map: Record<string, string> = {};
      dataLayersArray?.forEach((dl) => {
        map[dl.id] = dl.name;
      });
      setDataLayersMap(map);
    };
    if (canFilter) {
      void fetchDataLayers();
    }
  }, [apiService, canFilter]);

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
    <FilterSection
      onRemoveAllFilters={handleRemoveAllFilters}
      currentFilters={currentFilters}
      nameFilterValue={nameFilter?.value as string | undefined}
      onSearchChange={handleSearchChange}
      onFilterIconClick={user ? handleToggleFiltersPanel : undefined}
    >
      {user && scopeFilter && (
        <AppliedFilterChip
          label={t('domains.maps.fields.scope')}
          value={t(`domains.maps.scopeTypes.${(scopeFilter.value as string).toUpperCase()}`)}
          onRemove={() => handleRemoveFilter(SCOPE_FIELD_NAME)}
          testId="applied-scope-filter-box"
        />
      )}

      {user && canFilter && styleFilter && (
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

          {canFilter && (
            <FilterAutocomplete
              value={dataLayers.find((dl) => dl.id === tempStyle) ?? null}
              onChange={handleStyleChange}
              options={dataLayers}
              getOptionLabel={getStyleLabel}
              label={t('domains.maps.fields.style')}
              isOptionEqualToValue={isStyleEqual}
            />
          )}
        </FilterPanelContent>

        <FilterPanelActions
          onReset={handleReset}
          onApply={handleApply}
          disabled={!tempScope && !tempStyle}
        />
      </FilterPanel>
    </FilterSection>
  );
}

export default MapsFilter;
