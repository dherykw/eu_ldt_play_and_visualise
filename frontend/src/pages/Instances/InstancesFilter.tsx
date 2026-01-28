// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dayjs } from 'dayjs';
import FilterContainer from '../../components/Filters/FilterContainer';
import InstancesSearchField from './InstancesSearchField';
import FilterPanel from '../../components/Filters/FilterPanel';
import AppliedFilterChip from '../../components/Filters/AppliedFilterChip';
import FilterPanelActions from '../../components/Filters/FilterPanelActions';
import FilterPanelContent from '../../components/Filters/FilterPanelContent';
import InstancesDatePickerField from './components/InstancesDatePickerField';
import { IFilter, IFilterOperator } from '../../config/interfaces';
import { parseDateSearch } from '../../utils/parseDateSearch';

interface InstancesFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
  readonly showDateFilters: boolean;
  readonly onDateRangeChange: (fromDate: Dayjs | null, toDate: Dayjs | null) => void;
  readonly onCloseDateFilters: () => void;
  readonly onToggleDateFilters: () => void;
}

interface AppliedDateFilter {
  fromDate: Dayjs;
  toDate: Dayjs;
}

function InstancesFilter({
  onFiltersChange,
  currentFilters,
  showDateFilters,
  onDateRangeChange,
  onCloseDateFilters,
  onToggleDateFilters,
}: InstancesFilterProps) {
  const { t } = useTranslation();
  const [fromDate, setFromDate] = useState<Dayjs | null>(null);
  const [toDate, setToDate] = useState<Dayjs | null>(null);
  const [fromDateError, setFromDateError] = useState<string>('');
  const [toDateError, setToDateError] = useState<string>('');
  const [searchText, setSearchText] = useState<string>('');
  const [appliedDateFilter, setAppliedDateFilter] = useState<AppliedDateFilter | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleSearchChange = useCallback(
    (value: string): void => {
      setSearchText(value);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        const newFilters = currentFilters.filter(
          (filter) => filter.field !== 'created_at' && filter.field !== 'id',
        );

        if (!value) {
          onFiltersChange(newFilters);
          return;
        }

        const parseResult = parseDateSearch(value);

        if (parseResult.type === 'valid') {
          const { startOfDay, endOfDay } = parseResult.dateRange;
          newFilters.push(
            { field: 'created_at', op: IFilterOperator.GTE, value: startOfDay },
            { field: 'created_at', op: IFilterOperator.LTE, value: endOfDay },
          );
          onFiltersChange(newFilters);
        } else if (parseResult.type === 'invalid') {
          newFilters.push({
            field: 'id',
            op: IFilterOperator.EQ,
            value: '00000000-0000-0000-0000-000000000000',
          });
          onFiltersChange(newFilters);
        } else {
          onFiltersChange(newFilters);
        }
      }, 300);
    },
    [currentFilters, onFiltersChange, appliedDateFilter, onDateRangeChange, onCloseDateFilters],
  );

  const handleRemoveAllFilters = useCallback((): void => {
    setAppliedDateFilter(null);
    setFromDate(null);
    setToDate(null);
    setFromDateError('');
    setToDateError('');
    onDateRangeChange(null, null);
  }, [onDateRangeChange]);

  const handleCloseDateFilters = useCallback(() => {
    setFromDateError('');
    setToDateError('');
    onCloseDateFilters();
  }, [onCloseDateFilters]);

  const handleResetDateFilters = useCallback(() => {
    setFromDate(null);
    setToDate(null);
    setFromDateError('');
    setToDateError('');
    setAppliedDateFilter(null);
    onDateRangeChange(null, null);
  }, [onDateRangeChange]);

  const handleApplyDateFilters = useCallback(() => {
    const hasFromDate = !!fromDate;
    const hasToDate = !!toDate;

    setFromDateError(hasFromDate ? '' : t('common.required_field'));
    setToDateError(hasToDate ? '' : t('common.required_field'));

    const isValid = hasFromDate && hasToDate;
    const hasDateRangeError = isValid && fromDate.isAfter(toDate);

    if (hasDateRangeError) {
      setFromDateError(t('common.date_range_invalid'));
      return;
    }

    if (isValid) {
      setAppliedDateFilter({ fromDate, toDate });
      onDateRangeChange(fromDate, toDate);
      onCloseDateFilters();
    }
  }, [fromDate, toDate, onDateRangeChange, t, searchText, onFiltersChange, onCloseDateFilters]);

  const handleRemoveDateFilter = useCallback(() => {
    setAppliedDateFilter(null);
    setFromDate(null);
    setToDate(null);
    onDateRangeChange(null, null);
  }, [onDateRangeChange]);

  return (
    <Box
      sx={{ padding: '20px 20px 20px 0px', position: 'relative' }}
      data-testid="filters-container"
    >
      <FilterContainer
        onRemoveAllFilters={handleRemoveAllFilters}
        currentFilterValues={currentFilters}
        showClearButton={!!appliedDateFilter}
      >
        <InstancesSearchField
          value={searchText}
          onChange={handleSearchChange}
          onFilterIconClick={onToggleDateFilters}
        />
      </FilterContainer>

      {appliedDateFilter && (
        <AppliedFilterChip
          label={t('common.creation_date')}
          value={`${appliedDateFilter.fromDate.format('DD/MM/YYYY')} - ${appliedDateFilter.toDate.format('DD/MM/YYYY')}`}
          onRemove={handleRemoveDateFilter}
          testId="applied-date-filter-box"
        />
      )}

      <FilterPanel open={showDateFilters} onClose={handleCloseDateFilters}>
        <FilterPanelContent>
          <InstancesDatePickerField
            label={t('common.from_date')}
            value={fromDate}
            onChange={(newValue: Dayjs | null) => {
              setFromDate(newValue);
              if (newValue) {
                setFromDateError('');
                if (toDate?.isBefore(newValue)) {
                  setFromDateError(t('common.date_range_invalid'));
                }
              }
            }}
            error={fromDateError}
          />
          <InstancesDatePickerField
            label={t('common.to_date')}
            value={toDate}
            onChange={(newValue: Dayjs | null) => {
              setToDate(newValue);
              if (newValue) {
                setToDateError('');
                if (fromDate?.isAfter(newValue)) {
                  setFromDateError(t('common.date_range_invalid'));
                } else {
                  setFromDateError('');
                }
              }
            }}
            error={toDateError}
            minDate={fromDate ?? undefined}
          />
        </FilterPanelContent>

        <FilterPanelActions
          onReset={handleResetDateFilters}
          onApply={handleApplyDateFilters}
          disabled={!fromDate && !toDate}
        />
      </FilterPanel>
    </Box>
  );
}

export default InstancesFilter;
