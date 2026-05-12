// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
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
import { useActiveSession } from '../../context/ActiveSessionContext';
import useServerAutocomplete from '../../hooks/useServerAutocomplete';

interface ReportsFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
  readonly showMapFilter?: boolean;
  readonly providedMaps?: MapOption[];
}

interface MapOption {
  id: string;
  name: string;
}

const MAP_FIELD_NAME = 'map_id';
const SCOPE_FIELD_NAME = 'scope';
const FREQUENCY_FIELD_NAME = 'frecuency';
const REPORT_SCOPES = ['PRIVATE', 'RESTRICTED', 'PUBLIC'];
const FREQUENCY_TYPES = ['ONE_TIME', 'WEEKLY', 'MONTHLY', 'CUSTOM'];

export const getFrequencyFromFilterValue = (filterValue: string): string => {
  if (filterValue === 'COUNT=1') return 'ONE_TIME';
  if (filterValue === 'WKST=MO') return 'CUSTOM';
  if (filterValue === 'WKST=SU') return 'WEEKLY';
  if (filterValue.startsWith('FREQ=')) {
    return filterValue.replace('FREQ=', '');
  }
  return filterValue;
};

export const getFilterValueForFrequency = (frequency: string): string => {
  if (frequency === 'ONE_TIME') return 'COUNT=1';
  if (frequency === 'CUSTOM') return 'WKST=MO';
  if (frequency === 'WEEKLY') return 'WKST=SU';
  return `FREQ=${frequency}`;
};

function ReportsFilter({
  onFiltersChange,
  currentFilters,
  showMapFilter = true,
  providedMaps,
}: ReportsFilterProps) {
  const { t } = useTranslation();
  const { user } = useActiveSession();
  const isUserLoggedIn = !!user;
  const {
    options: fetchedMaps,
    loading: loadingMaps,
    search: searchMaps,
  } = useServerAutocomplete<MapOption>({
    resourceName: 'maps',
    pageSize: 10,
  });
  const [maps, setMaps] = useState<MapOption[]>(providedMaps ?? []);
  const [tempMap, setTempMap] = useState<string>('');
  const [tempScope, setTempScope] = useState<string>('');
  const [tempFrequency, setTempFrequency] = useState<string>('');

  const {
    showFiltersPanel,
    handleToggleFiltersPanel,
    handleCloseFiltersPanel,
    handleSearchChange,
    handleRemoveAllFilters,
    handleRemoveFilter,
    getFilterValue,
  } = useFilterPanel({ currentFilters, onFiltersChange });

  const mapFilter = currentFilters.find((filter) => filter.field === MAP_FIELD_NAME);
  const scopeFilter = currentFilters.find((filter) => filter.field === SCOPE_FIELD_NAME);
  const frequencyFilter = currentFilters.find((filter) => filter.field === FREQUENCY_FIELD_NAME);
  const nameFilter = currentFilters.find((filter) => filter.field === 'name');

  useEffect(() => {
    if (providedMaps) {
      setMaps(providedMaps);
    } else if (showMapFilter) {
      setMaps(fetchedMaps);
    }
  }, [providedMaps, showMapFilter, fetchedMaps]);

  useEffect(() => {
    if (showFiltersPanel) {
      setTempMap(getFilterValue(MAP_FIELD_NAME));
      setTempScope(getFilterValue(SCOPE_FIELD_NAME));
      const freqValue = getFilterValue(FREQUENCY_FIELD_NAME);
      setTempFrequency(freqValue ? getFrequencyFromFilterValue(freqValue) : '');
    }
  }, [showFiltersPanel, getFilterValue]);

  const handleReset = () => {
    setTempMap('');
    setTempScope('');
    setTempFrequency('');
  };

  const handleApply = () => {
    const newFilters = currentFilters.filter(
      (filter) =>
        filter.field !== MAP_FIELD_NAME &&
        filter.field !== SCOPE_FIELD_NAME &&
        filter.field !== FREQUENCY_FIELD_NAME &&
        filter.field !== 'name',
    );

    const nameFilterValue = nameFilter?.value;
    if (nameFilterValue) {
      newFilters.push(nameFilter);
    }

    if (showMapFilter && tempMap) {
      newFilters.push({ field: MAP_FIELD_NAME, op: IFilterOperator.EQ, value: tempMap });
    }
    if (isUserLoggedIn && tempScope) {
      newFilters.push({ field: SCOPE_FIELD_NAME, op: IFilterOperator.EQ, value: tempScope });
    }
    if (tempFrequency) {
      newFilters.push({
        field: FREQUENCY_FIELD_NAME,
        op: IFilterOperator.LK,
        value: getFilterValueForFrequency(tempFrequency),
      });
    }

    onFiltersChange(newFilters);
    handleCloseFiltersPanel();
  };

  const handleMapChange = (newValue: MapOption | null) => {
    setTempMap(newValue?.id ?? '');
  };

  const handleScopeChange = (newValue: string | null) => {
    setTempScope(newValue ?? '');
  };

  const handleFrequencyChange = (newValue: string | null) => {
    setTempFrequency(newValue ?? '');
  };

  const getMapLabel = (option: MapOption) => option.name;
  const isMapEqual = (option: MapOption, value: MapOption | null) => option.id === value?.id;
  const getScopeLabel = (option: string) => t(`domains.reports.scope.${option.toLowerCase()}`);
  const isScopeEqual = (option: string, value: string) => option === value;
  const getFrequencyLabel = (option: string) =>
    t(`domains.reports.frequency.${option === 'ONE_TIME' ? 'oneTime' : option.toLowerCase()}`);
  const isFrequencyEqual = (option: string, value: string) => option === value;

  const getMapFilterValue = (mapValue: string) => {
    const foundMap = maps.find((m) => m.id === mapValue);
    if (foundMap?.name) {
      return foundMap.name;
    }
    return mapValue;
  };

  return (
    <FilterSection
      onRemoveAllFilters={handleRemoveAllFilters}
      currentFilters={currentFilters}
      nameFilterValue={nameFilter?.value as string | undefined}
      onSearchChange={handleSearchChange}
      onFilterIconClick={handleToggleFiltersPanel}
    >
      {mapFilter && showMapFilter && (
        <AppliedFilterChip
          label={t('domains.reports.fields.map')}
          value={getMapFilterValue(mapFilter.value as string)}
          onRemove={() => handleRemoveFilter(MAP_FIELD_NAME)}
          testId="applied-map-filter-box"
        />
      )}

      {scopeFilter && isUserLoggedIn && (
        <AppliedFilterChip
          label={t('domains.reports.fields.scope')}
          value={t(`domains.reports.scope.${(scopeFilter.value as string).toLowerCase()}`)}
          onRemove={() => handleRemoveFilter(SCOPE_FIELD_NAME)}
          testId="applied-scope-filter-box"
        />
      )}

      {frequencyFilter && (
        <AppliedFilterChip
          label={t('domains.reports.fields.frequency')}
          value={(() => {
            const originalFrequency = getFrequencyFromFilterValue(frequencyFilter.value as string);
            return t(
              `domains.reports.frequency.${originalFrequency === 'ONE_TIME' ? 'oneTime' : originalFrequency.toLowerCase()}`,
            );
          })()}
          onRemove={() => handleRemoveFilter(FREQUENCY_FIELD_NAME)}
          testId="applied-frequency-filter-box"
        />
      )}

      <FilterPanel open={showFiltersPanel} onClose={handleCloseFiltersPanel}>
        <FilterPanelContent>
          {showMapFilter && (
            <FilterAutocomplete
              value={maps.find((m) => m.id === tempMap) ?? null}
              onChange={handleMapChange}
              options={maps}
              getOptionLabel={getMapLabel}
              label={t('domains.reports.fields.map')}
              isOptionEqualToValue={isMapEqual}
              onInputChange={searchMaps}
              loading={loadingMaps}
            />
          )}

          {isUserLoggedIn && (
            <FilterAutocomplete
              value={tempScope || null}
              onChange={handleScopeChange}
              options={REPORT_SCOPES}
              getOptionLabel={getScopeLabel}
              label={t('domains.reports.fields.scope')}
              isOptionEqualToValue={isScopeEqual}
            />
          )}

          <FilterAutocomplete
            value={tempFrequency || null}
            onChange={handleFrequencyChange}
            options={FREQUENCY_TYPES}
            getOptionLabel={getFrequencyLabel}
            label={t('domains.reports.fields.frequency')}
            isOptionEqualToValue={isFrequencyEqual}
          />
        </FilterPanelContent>

        <FilterPanelActions
          onReset={handleReset}
          onApply={handleApply}
          disabled={
            showMapFilter
              ? !tempMap && (!isUserLoggedIn || !tempScope) && !tempFrequency
              : (!isUserLoggedIn || !tempScope) && !tempFrequency
          }
        />
      </FilterPanel>
    </FilterSection>
  );
}

export default ReportsFilter;
