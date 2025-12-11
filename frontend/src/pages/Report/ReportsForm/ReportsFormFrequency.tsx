// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionSummary,
  Box,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  InputLabel,
  MenuItem,
  OutlinedInput,
  Radio,
  RadioGroup,
  Select,
  Typography,
  Chip,
} from '@mui/material';
import dayjs from 'dayjs';
import React, { useEffect } from 'react';
import {
  Control,
  Controller,
  UseFormGetValues,
  UseFormTrigger,
  useFormState,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVDatePicker from '../../../components/PVDatePicker/PVDatePicker';
import PVTextField from '../../../components/Forms/PVTextField';
import PVTimePicker from '../../../components/PVTimePicker/PVTimePicker';
import { ReportsFormData } from '../../../models/reports.model';
import validateTimeNotInPast from '../../../components/Forms/validations/validateTimeNotInPast';

interface ReportsFormFrequencyProps {
  readonly control: Control<ReportsFormData>;
  readonly getValues: UseFormGetValues<ReportsFormData>;
  readonly trigger: UseFormTrigger<ReportsFormData>;
  readonly freqType: string;
  readonly watchedStartDate: string | null;
  readonly watchedMonthDay: number | string;
  readonly isReadOnly?: boolean;
}

function ReportsFormFrequency({
  control,
  getValues,
  trigger,
  freqType,
  watchedStartDate,
  watchedMonthDay,
  isReadOnly = false,
}: ReportsFormFrequencyProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';

  const { errors, isSubmitted } = useFormState({ control });

  const monthDayValue = Number(watchedMonthDay);
  const endDateMinDate = watchedStartDate ? dayjs(watchedStartDate) : dayjs();

  useEffect(() => {
    const endDate = getValues('frecuency.endDate');
    if (endDate) {
      trigger('frecuency.endDate');
    }
  }, [watchedMonthDay, watchedStartDate, freqType, getValues, trigger]);

  const DAYS_OF_WEEK = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

  const timePickerRules = {
    required: t('common.required_field'),
    validate: (val: unknown) => {
      const timeVal = val as string | null;
      const startDate = getValues('frecuency.startDate');

      if (!validateTimeNotInPast(timeVal, startDate)) {
        return t(`${TRANSLATION_PREFIX}.errors.timeInPast`);
      }
      return true;
    },
  };

  const startDateRules = { required: t('common.required_field') };

  const validateMonthlyDateRange = (endDate: string, monthDayNum: number): boolean => {
    const start = dayjs(watchedStartDate);
    const end = dayjs(endDate);
    let current = start;

    while (current.isBefore(end) || current.isSame(end, 'month')) {
      const daysInMonth = current.daysInMonth();
      const isLastMonth = current.isSame(end, 'month');
      const isFirstMonth = current.isSame(start, 'month');

      if (monthDayNum <= daysInMonth) {
        if (isFirstMonth && monthDayNum < start.date()) {
          current = current.add(1, 'month');
          continue;
        }
        if (isLastMonth && monthDayNum > end.date()) {
          current = current.add(1, 'month');
          continue;
        }
        return true;
      }
      current = current.add(1, 'month');
    }
    return false;
  };

  const validateWeeklyDateRange = (endDate: string, dayOfWeek: string): boolean => {
    const start = dayjs(watchedStartDate);
    const end = dayjs(endDate);
    const dayMap = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 0 };
    const targetDay = dayMap[dayOfWeek as keyof typeof dayMap];
    let current = start;

    while (current.isBefore(end) || current.isSame(end, 'day')) {
      if (current.day() === targetDay) {
        return true;
      }
      current = current.add(1, 'day');
    }
    return false;
  };

  const validateLastDayStrategy = (endDate: string): boolean => {
    const start = dayjs(watchedStartDate);
    const end = dayjs(endDate);
    let current = start;

    while (current.isBefore(end) || current.isSame(end, 'month')) {
      const lastDayOfMonth = current.endOf('month').date();
      const isFirstMonth = current.isSame(start, 'month');
      const isLastMonth = current.isSame(end, 'month');

      if (isFirstMonth && lastDayOfMonth < start.date()) {
        current = current.add(1, 'month');
        continue;
      }
      if (isLastMonth && lastDayOfMonth > end.date()) {
        current = current.add(1, 'month');
        continue;
      }

      return true;
    }
    return false;
  };

  const validateMonthlyEndDate = (endDate: string, monthDayNum: number): string | true => {
    if (monthDayNum >= 29 && monthDayNum <= 31) {
      const monthlyStrategy = getValues('frecuency.monthlyStrategy');

      if (monthlyStrategy === 'SKIP') {
        const hasValidMonth = validateMonthlyDateRange(endDate, monthDayNum);
        if (!hasValidMonth) {
          return t('domains.reports.errors.noValidMonthsInRange', { day: monthDayNum });
        }
      } else if (monthlyStrategy === 'LAST_DAY') {
        const hasValidExecution = validateLastDayStrategy(endDate);
        if (!hasValidExecution) {
          return t('domains.reports.errors.noValidExecutionDates');
        }
      }
    } else if (monthDayNum >= 1 && monthDayNum <= 28) {
      const hasValidMonth = validateMonthlyDateRange(endDate, monthDayNum);
      if (!hasValidMonth) {
        return t('domains.reports.errors.noValidExecutionDates');
      }
    }
    return true;
  };

  const validateWeeklyEndDate = (endDate: string): string | true => {
    const daysOfWeek = getValues('frecuency.daysOfWeek');
    if (daysOfWeek && daysOfWeek.length > 0) {
      const hasValidDay = validateWeeklyDateRange(endDate, daysOfWeek[0]);
      if (!hasValidDay) {
        return t('domains.reports.errors.noValidExecutionDates');
      }
    }
    return true;
  };

  const validateCustomEndDate = (endDate: string): string | true => {
    const daysOfWeek = getValues('frecuency.daysOfWeek');
    if (daysOfWeek && daysOfWeek.length > 0) {
      const hasAnyValidDay = daysOfWeek.some((day: string) =>
        validateWeeklyDateRange(endDate, day),
      );
      if (!hasAnyValidDay) {
        return t('domains.reports.errors.noValidExecutionDates');
      }
    }
    return true;
  };

  const getEndDateRules = (isRequired = true) => ({
    ...(isRequired && { required: t('common.required_field') }),
    validate: (val: unknown) => {
      const endDate = val as string | null;

      if (!endDate || !watchedStartDate) {
        return true;
      }

      if (freqType === 'MONTHLY') {
        return validateMonthlyEndDate(endDate, Number(watchedMonthDay));
      }

      if (freqType === 'WEEKLY') {
        return validateWeeklyEndDate(endDate);
      }

      if (freqType === 'CUSTOM') {
        return validateCustomEndDate(endDate);
      }

      return true;
    },
  });

  function renderDaysMenuItems() {
    return DAYS_OF_WEEK.map((day) => (
      <MenuItem key={day} value={day}>
        {t(`common.days.${day}`)}
      </MenuItem>
    ));
  }

  function renderFormHelperText(
    fieldState: { error?: { message?: string } },
    isMultiple: boolean = true,
  ) {
    const helperKey = isMultiple ? 'selectDays' : 'selectDay';
    return (
      <FormHelperText error={!!fieldState.error}>
        {fieldState.error
          ? fieldState.error.message
          : t(`${TRANSLATION_PREFIX}.helpers.${helperKey}`)}
      </FormHelperText>
    );
  }

  function renderTimePicker() {
    return (
      <Box sx={{ minWidth: 200 }}>
        <PVTimePicker
          name="frecuency.time"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.time`)}
          rules={timePickerRules}
          trigger={trigger}
          disabled={isReadOnly}
        />
      </Box>
    );
  }

  function renderDatePickers(endDateRequired = true) {
    return (
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
          <PVDatePicker
            name="frecuency.startDate"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.startDate`)}
            rules={startDateRules}
            minDate={dayjs()}
            trigger={trigger}
            disabled={isReadOnly}
          />
        </Box>
        <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
          <PVDatePicker
            name="frecuency.endDate"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.endDate`)}
            rules={getEndDateRules(endDateRequired)}
            minDate={endDateMinDate}
            trigger={trigger}
            disabled={isReadOnly}
          />
        </Box>
      </Box>
    );
  }

  useEffect(() => {
    if (isSubmitted) {
      trigger();
    }
  }, [freqType, isSubmitted, trigger]);

  return (
    <Accordion className="accordion-style" defaultExpanded sx={{ mt: 2 }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography>{t(`${TRANSLATION_PREFIX}.sections.frequency`)}</Typography>
      </AccordionSummary>
      <Box
        component="fieldset"
        disabled={isReadOnly}
        sx={{ padding: '16px', border: 'none', m: 0, p: '16px' }}
      >
        <FormControl component="fieldset" sx={{ mb: 1, width: '100%' }}>
          <FormLabel component="legend">{t(`${TRANSLATION_PREFIX}.fields.frequency`)}</FormLabel>
          <Controller
            name="frecuency.freqType"
            control={control}
            render={({ field }) => (
              <RadioGroup
                name={field.name}
                value={field.value}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) {
                    setTimeout(() => trigger(), 0);
                  }
                }}
                onBlur={field.onBlur}
                row
              >
                <FormControlLabel
                  value="ONE_TIME"
                  control={<Radio />}
                  label={t(`${TRANSLATION_PREFIX}.frequency.oneTime`)}
                  disabled={isReadOnly}
                />
                <FormControlLabel
                  value="WEEKLY"
                  control={<Radio />}
                  label={t(`${TRANSLATION_PREFIX}.frequency.weekly`)}
                  disabled={isReadOnly}
                />
                <FormControlLabel
                  value="MONTHLY"
                  control={<Radio />}
                  label={t(`${TRANSLATION_PREFIX}.frequency.monthly`)}
                  disabled={isReadOnly}
                />
                <FormControlLabel
                  value="CUSTOM"
                  control={<Radio />}
                  label={t(`${TRANSLATION_PREFIX}.frequency.custom`)}
                  disabled={isReadOnly}
                />
              </RadioGroup>
            )}
          />
        </FormControl>

        <Box sx={{ mt: 1, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {freqType === 'ONE_TIME' && (
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ minWidth: '300px' }}>
                <PVDatePicker
                  name="frecuency.startDate"
                  control={control}
                  label={t(`${TRANSLATION_PREFIX}.fields.startDate`)}
                  rules={{ required: t('common.required_field') }}
                  minDate={dayjs()}
                  trigger={trigger}
                  disabled={isReadOnly}
                />
              </Box>
              <Box sx={{ minWidth: '200px' }}>
                <PVTimePicker
                  name="frecuency.time"
                  control={control}
                  label={t(`${TRANSLATION_PREFIX}.fields.time`)}
                  rules={timePickerRules}
                  trigger={trigger}
                  disabled={isReadOnly}
                />
              </Box>
            </Box>
          )}

          {freqType === 'WEEKLY' && (
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <FormControl sx={{ minWidth: 250 }} error={!!errors.frecuency?.daysOfWeek}>
                  <InputLabel id="days-label-weekly">
                    {t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)}
                  </InputLabel>
                  <Controller
                    name="frecuency.daysOfWeek"
                    control={control}
                    rules={{
                      required: t('common.required_field'),
                      validate: (val) => (val && val.length > 0) || t('common.required_field'),
                    }}
                    render={({ field, fieldState }) => (
                      <>
                        <Select
                          name={field.name}
                          onBlur={field.onBlur}
                          labelId="days-label-weekly"
                          multiple={false}
                          value={field.value?.[0] || ''}
                          onChange={(e) => {
                            field.onChange([e.target.value]);
                            trigger('frecuency.daysOfWeek');
                          }}
                          input={
                            <OutlinedInput label={t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)} />
                          }
                          error={!!fieldState.error}
                          disabled={isReadOnly}
                        >
                          {renderDaysMenuItems()}
                        </Select>
                        {renderFormHelperText(fieldState, false)}
                      </>
                    )}
                  />
                </FormControl>

                {renderTimePicker()}
              </Box>

              {renderDatePickers()}
            </Box>
          )}

          {freqType === 'MONTHLY' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ minWidth: '150px' }}>
                  <PVTextField
                    name="frecuency.monthDay"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.dayOfMonth`)}
                    type="number"
                    rules={{
                      required: t('common.required_field'),
                      min: { value: 1, message: 'Min 1' },
                      max: { value: 31, message: 'Max 31' },
                    }}
                    muiProps={{
                      InputProps: {
                        className: 'input-style',
                        inputProps: { min: 1, max: 31 },
                      },
                      disabled: isReadOnly,
                    }}
                  />
                </Box>

                {renderTimePicker()}
              </Box>

              {monthDayValue >= 29 && monthDayValue <= 31 && (
                <FormControl
                  component="fieldset"
                  sx={{ border: '1px solid #ccc', p: 2, borderRadius: 1 }}
                >
                  <FormLabel component="legend" sx={{ fontSize: '0.875rem' }}>
                    {t(`${TRANSLATION_PREFIX}.labels.shortMonthHandling`)}
                  </FormLabel>
                  <Controller
                    name="frecuency.monthlyStrategy"
                    control={control}
                    defaultValue="SKIP"
                    render={({ field }) => (
                      <RadioGroup
                        name={field.name}
                        value={field.value}
                        onChange={(e) => {
                          field.onChange(e);
                          const endDate = getValues('frecuency.endDate');
                          if (endDate) {
                            trigger('frecuency.endDate');
                          }
                        }}
                        onBlur={field.onBlur}
                      >
                        <FormControlLabel
                          value="LAST_DAY"
                          control={<Radio size="small" disabled={isReadOnly} />}
                          label={t(`${TRANSLATION_PREFIX}.frequency.moveToLastDay`)}
                        />
                        <FormControlLabel
                          value="SKIP"
                          control={<Radio size="small" disabled={isReadOnly} />}
                          label={t(`${TRANSLATION_PREFIX}.frequency.skipShortMonths`)}
                        />
                      </RadioGroup>
                    )}
                  />
                </FormControl>
              )}

              {renderDatePickers()}
            </Box>
          )}

          {freqType === 'CUSTOM' && (
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <FormControl sx={{ minWidth: 250 }} error={!!errors.frecuency?.daysOfWeek}>
                  <InputLabel id="days-label">
                    {t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)}
                  </InputLabel>
                  <Controller
                    name="frecuency.daysOfWeek"
                    control={control}
                    rules={{
                      required: t('common.required_field'),
                      validate: (val) => (val && val.length > 0) || t('common.required_field'),
                    }}
                    render={({ field, fieldState }) => (
                      <>
                        <Select
                          name={field.name}
                          value={field.value}
                          onChange={(e) => {
                            field.onChange(e);
                            trigger('frecuency.daysOfWeek');
                          }}
                          onBlur={field.onBlur}
                          labelId="days-label"
                          multiple
                          input={
                            <OutlinedInput label={t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)} />
                          }
                          error={!!fieldState.error}
                          disabled={isReadOnly}
                          renderValue={(selected) => (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                              {selected.map((value) => (
                                <Chip key={value} label={t(`common.days.${value}`)} size="small" />
                              ))}
                            </Box>
                          )}
                        >
                          {renderDaysMenuItems()}
                        </Select>
                        {renderFormHelperText(fieldState)}
                      </>
                    )}
                  />
                </FormControl>

                {renderTimePicker()}
              </Box>

              {renderDatePickers(false)}
            </Box>
          )}
        </Box>
      </Box>
    </Accordion>
  );
}

export default ReportsFormFrequency;
