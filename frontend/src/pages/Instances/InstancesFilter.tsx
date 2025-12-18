// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box, IconButton, Paper } from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dayjs } from 'dayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import FilterContainer from '../../components/Filters/FilterContainer';
import InstancesSearchField from './InstancesSearchField';
import PVButton from '../../components/PVButton/PVButton';
import { IFilter, IFilterOperator } from '../../config/interfaces';
import { parseDateSearch } from '../../utils/parseDateSearch';
import 'dayjs/locale/es';

interface InstancesFilterProps {
  readonly onFiltersChange: (filters: IFilter[]) => void;
  readonly currentFilters: IFilter[];
  readonly showDateFilters: boolean;
  readonly onDateRangeChange: (fromDate: Dayjs | null, toDate: Dayjs | null) => void;
  readonly onCloseDateFilters: () => void;
  readonly onToggleDateFilters: () => void;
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
          const shouldResetDates = fromDate || toDate;
          if (shouldResetDates) {
            setFromDate(null);
            setToDate(null);
            onDateRangeChange(null, null);
          }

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
    [currentFilters, onFiltersChange, fromDate, toDate, onDateRangeChange],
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
    onDateRangeChange(null, null);
  }, [onDateRangeChange]);

  const handleApplyDateFilters = useCallback(() => {
    const hasFromDate = !!fromDate;
    const hasToDate = !!toDate;

    setFromDateError(hasFromDate ? '' : t('common.required_field'));
    setToDateError(hasToDate ? '' : t('common.required_field'));

    const isValid = hasFromDate && hasToDate;

    if (isValid) {
      if (searchText) {
        setSearchText('');
        onFiltersChange([]);
      }
      onDateRangeChange(fromDate, toDate);
    }
  }, [fromDate, toDate, onDateRangeChange, t, searchText, onFiltersChange]);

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

      {showDateFilters && (
        <Paper
          sx={{
            position: 'absolute',
            top: '80px',
            left: 0,
            width: '700px',
            height: '257px',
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
              gap: '16px',
              width: '652px',
            }}
          >
            <Box sx={{ width: '318px' }}>
              <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
                <DatePicker
                  label={t('common.from_date')}
                  value={fromDate}
                  onChange={(newValue: Dayjs | null) => {
                    setFromDate(newValue);
                    if (newValue) setFromDateError('');
                  }}
                  slotProps={{
                    textField: {
                      sx: { height: '48px', width: '100%' },
                      error: !!fromDateError,
                      helperText: fromDateError,
                      required: true,
                    },
                  }}
                />
              </LocalizationProvider>
            </Box>
            <Box sx={{ width: '318px' }}>
              <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
                <DatePicker
                  label={t('common.to_date')}
                  value={toDate}
                  onChange={(newValue: Dayjs | null) => {
                    setToDate(newValue);
                    if (newValue) setToDateError('');
                  }}
                  minDate={fromDate || undefined}
                  slotProps={{
                    textField: {
                      sx: { height: '48px', width: '100%' },
                      error: !!toDateError,
                      helperText: toDateError,
                      required: true,
                    },
                  }}
                />
              </LocalizationProvider>
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '16px',
            }}
          >
            <PVButton
              onClick={handleResetDateFilters}
              variants={{ type: 'secondary', scope: 'crud' }}
              modifiers={{ disabled: !fromDate && !toDate }}
            >
              {t('common.reset')}
            </PVButton>
            <PVButton
              onClick={handleApplyDateFilters}
              variants={{ type: 'primary', scope: 'crud' }}
              modifiers={{ disabled: !fromDate && !toDate }}
            >
              {t('common.apply')}
            </PVButton>
          </Box>
        </Paper>
      )}
    </Box>
  );
}

export default InstancesFilter;
