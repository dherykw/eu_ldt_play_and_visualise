// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box, IconButton, Paper, Typography } from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dayjs } from 'dayjs';
import FilterContainer from '../../components/Filters/FilterContainer';
import InstancesSearchField from './InstancesSearchField';
import PVButton from '../../components/PVButton/PVButton';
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

        if (appliedDateFilter) {
          setAppliedDateFilter(null);
          setFromDate(null);
          setToDate(null);
          setFromDateError('');
          setToDateError('');
          onDateRangeChange(null, null);
          onCloseDateFilters();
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
    setSearchText('');
    onFiltersChange([]);
  }, [onFiltersChange]);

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
      if (searchText) {
        setSearchText('');
        onFiltersChange([]);
      }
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
        onFiltersChange={onFiltersChange}
      >
        <InstancesSearchField
          value={searchText}
          onChange={handleSearchChange}
          onFilterIconClick={onToggleDateFilters}
        />
      </FilterContainer>

      {appliedDateFilter && (
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#FBE186',
            borderRadius: '8px',
            padding: '6px 8px',
            marginTop: '12px',
            height: '32px',
          }}
          data-testid="applied-date-filter-box"
        >
          <CheckOutlinedIcon sx={{ fontSize: '20px', color: '#000' }} />
          <Typography
            component="span"
            sx={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#000',
            }}
          >
            {t('common.creation_date')}:
          </Typography>
          <Typography
            component="span"
            sx={{
              fontSize: '14px',
              fontWeight: 400,
              color: '#000',
            }}
          >
            {appliedDateFilter.fromDate.format('DD/MM/YYYY')} -{' '}
            {appliedDateFilter.toDate.format('DD/MM/YYYY')}
          </Typography>
          <IconButton
            size="small"
            onClick={handleRemoveDateFilter}
            sx={{
              padding: '4px',
              marginLeft: '4px',
            }}
            data-testid="remove-date-filter-button"
          >
            <CloseIcon sx={{ fontSize: '18px', color: '#000' }} />
          </IconButton>
        </Box>
      )}

      {showDateFilters && (
        <Paper
          sx={{
            position: 'absolute',
            top: '80px',
            left: 0,
            width: { xs: '100%', sm: '520px', md: '700px' },
            maxWidth: '700px',
            height: 'auto',
            minHeight: { xs: 'auto', md: '257px' },
            borderRadius: '16px',
            backgroundColor: '#FCFCFC',
            paddingTop: '60px',
            paddingLeft: '24px',
            paddingRight: '24px',
            paddingBottom: '24px',
            zIndex: 1000,
            boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '24px',
          }}
          data-testid="date-filters-panel"
        >
          <IconButton
            onClick={handleCloseDateFilters}
            sx={{
              position: 'absolute',
              top: '16px',
              right: '16px',
            }}
            data-testid="close-date-filters-button"
          >
            <ClearIcon />
          </IconButton>

          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              gap: '16px',
              width: '100%',
            }}
          >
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
              minDate={fromDate || undefined}
            />
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: '16px',
            }}
          >
            <Box sx={{ '& button': { border: 'none' } }}>
              <PVButton
                onClick={handleResetDateFilters}
                variants={{ type: 'secondary', scope: 'crud' }}
                modifiers={{ disabled: !fromDate && !toDate }}
              >
                {t('common.reset')}
              </PVButton>
            </Box>
            <Box>
              <PVButton
                onClick={handleApplyDateFilters}
                variants={{ type: 'primary', scope: 'crud' }}
                modifiers={{ disabled: !fromDate && !toDate }}
              >
                {t('common.apply')}
              </PVButton>
            </Box>
          </Box>
        </Paper>
      )}
    </Box>
  );
}

export default InstancesFilter;
