// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionSummary,
  Box,
  Chip,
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
} from '@mui/material';
import dayjs from 'dayjs';
import React, { useEffect } from 'react';
import {
  Control,
  Controller,
  FieldNamesMarkedBoolean,
  UseFormGetValues,
  UseFormSetValue,
  UseFormTrigger,
  useFormState,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx, inputStyleSx } from '../../../assets/styles/ComponentStyles';
import PVTextField from '../../../components/Forms/PVTextField';
import PVDatePicker from '../../../components/PVDatePicker/PVDatePicker';
import PVTimePicker from '../../../components/PVTimePicker/PVTimePicker';
import { ReportSchedule, ReportsFormData } from '../../../models/reports.model';
import theme from '../../../theme/theme';
import { DAYS_OF_WEEK } from '../utils/reports.const';
import {
  combineTimeWithDate,
  getFieldsClearingStrategy,
  hasDirtyFrequencyFields,
  triggerRelatedValidations,
  validateEndDateValue,
  validateTimePickerValue,
} from '../utils/reportsUtils';

interface ReportsFormFrequencyProps {
  readonly control: Control<ReportsFormData>;
  readonly getValues: UseFormGetValues<ReportsFormData>;
  readonly setValue?: UseFormSetValue<ReportsFormData>;
  readonly trigger: UseFormTrigger<ReportsFormData>;
  readonly freqType: string;
  readonly watchedStartDate: string | null;
  readonly watchedMonthDay: number | string;
  readonly watchedEndDate?: string | null;
  readonly isReadOnly?: boolean;
  readonly dirtyFields?: Partial<Readonly<FieldNamesMarkedBoolean<ReportsFormData>>>;
}

function ReportsFormFrequency({
  control,
  getValues,
  setValue,
  trigger,
  freqType,
  watchedStartDate,
  watchedMonthDay,
  watchedEndDate,
  isReadOnly = false,
  dirtyFields,
}: ReportsFormFrequencyProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';

  const { errors, isSubmitted } = useFormState({ control });

  const monthDayValue = Number(watchedMonthDay);
  const endDateMinDate = watchedStartDate ? dayjs(watchedStartDate) : dayjs();

  const isDirty = hasDirtyFrequencyFields(dirtyFields);

  useEffect(() => {
    if (isSubmitted && isDirty) {
      const endDate = getValues('frecuency.endDate');
      if (endDate) {
        trigger('frecuency.endDate');
      }
    }
  }, [watchedMonthDay, watchedStartDate, freqType, getValues, trigger, isSubmitted, isDirty]);

  useEffect(() => {
    if (isSubmitted && isDirty) {
      const time = getValues('frecuency.time');
      if (time) {
        trigger('frecuency.time');
      }
    }
  }, [
    watchedStartDate,
    watchedEndDate,
    watchedMonthDay,
    freqType,
    getValues,
    trigger,
    isSubmitted,
    isDirty,
  ]);

  useEffect(() => {
    if (!setValue) return;

    const time = getValues('frecuency.time');
    if (time && watchedStartDate) {
      const combined = combineTimeWithDate(time, watchedStartDate);
      setValue('frecuency.time', combined, { shouldDirty: true });
    }
  }, [watchedStartDate, setValue, getValues]);

  useEffect(() => {
    if (!setValue) return;

    const currentDaysOfWeek = getValues('frecuency.daysOfWeek') || [];
    const currentMonthDay = getValues('frecuency.monthDay') || '';

    const { shouldClearDays, shouldClearMonth } = getFieldsClearingStrategy(
      freqType,
      currentDaysOfWeek,
      currentMonthDay,
    );

    if (shouldClearDays) {
      setValue('frecuency.daysOfWeek', [], { shouldDirty: true });
    }

    if (shouldClearMonth) {
      setValue('frecuency.monthDay', '', { shouldDirty: true });
    }
  }, [freqType, setValue, getValues]);

  const timePickerRules = {
    required: t('common.required_field'),
    validate: (val: unknown) => {
      const timeVal = val as string | null;
      const startDate = getValues('frecuency.startDate');
      const endDate = getValues('frecuency.endDate');
      const daysOfWeek = getValues('frecuency.daysOfWeek');
      const monthDay = getValues('frecuency.monthDay');

      return validateTimePickerValue(
        {
          startDate,
          freqType: freqType as ReportSchedule['freqType'],
          daysOfWeek,
          monthDay,
          endDate,
          monthlyStrategy: 'SKIP',
          time: timeVal,
        },
        isDirty,
        t,
      );
    },
  };

  const startDateRules = {
    required: t('common.required_field'),
    validate: (val: unknown) => {
      if (!isDirty) {
        return true;
      }

      const selectedDate = val as string | null;
      if (!selectedDate) {
        return true;
      }
      const isBeforeToday = dayjs(selectedDate).isBefore(dayjs(), 'day');
      if (isBeforeToday) {
        return t('domains.reports.errors.timeInPast');
      }
      return true;
    },
  };

  const getEndDateRules = (isRequired = true) => ({
    ...(isRequired && { required: t('common.required_field') }),
    validate: (val: unknown) => {
      const endDate = val as string | null;
      const startDate = getValues('frecuency.startDate');
      const monthlyStrategy = getValues('frecuency.monthlyStrategy');
      const daysOfWeek = getValues('frecuency.daysOfWeek');

      return validateEndDateValue(
        endDate,
        {
          startDate,
          freqType: freqType as ReportSchedule['freqType'],
          monthDay: String(monthDayValue),
          monthlyStrategy,
          daysOfWeek,
          endDate,
        },
        isDirty,
        t,
      );
    },
  });

  function renderDaysMenuItems() {
    return DAYS_OF_WEEK.map((day) => (
      <MenuItem key={day} value={day}>
        {t(`common.days.${day}`)}
      </MenuItem>
    ));
  }

  function renderFormHelperText(fieldState: { error?: { message?: string } }) {
    if (!fieldState.error) return null;
    return <FormHelperText error>{fieldState.error.message}</FormHelperText>;
  }

  function renderTimePicker() {
    return (
      <Box sx={{ minWidth: 300 }}>
        <PVTimePicker
          name="frecuency.time"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.time`) + ' *'}
          rules={timePickerRules}
          trigger={trigger}
          disabled={isReadOnly}
          referenceDate={watchedStartDate}
        />
      </Box>
    );
  }

  function renderDatePickers(endDateRequired = false) {
    return (
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ maxWidth: '300px', minWidth: '300px' }}>
          <PVDatePicker
            name="frecuency.startDate"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.startDate`) + ' *'}
            rules={startDateRules}
            minDate={dayjs()}
            trigger={trigger}
            disabled={isReadOnly}
          />
        </Box>
        <Box sx={{ maxWidth: '300px', minWidth: '300px' }}>
          <PVDatePicker
            name="frecuency.endDate"
            control={control}
            label={
              endDateRequired
                ? t(`${TRANSLATION_PREFIX}.fields.endDate`) + ' *'
                : t(`${TRANSLATION_PREFIX}.fields.endDate`)
            }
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
    if (isSubmitted && isDirty) {
      trigger();
    }
  }, [freqType, isSubmitted, trigger, isDirty]);

  return (
    <Accordion defaultExpanded sx={{ ...accordionStyleSx, mt: 2 }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography sx={{ ...theme.typography.labelLarge }}>
          {t(`${TRANSLATION_PREFIX}.sections.frequency`)}
        </Typography>
      </AccordionSummary>
      <Box
        component="fieldset"
        disabled={isReadOnly}
        sx={{ padding: '16px', border: 'none', m: 0, p: '0px 16px 16px 16px' }}
      >
        <FormControl component="fieldset" sx={{ mb: 1, width: '100%' }}>
          {/* <FormLabel component="legend">{t(`${TRANSLATION_PREFIX}.fields.frequency`)}</FormLabel> */}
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
                  label={t(`${TRANSLATION_PREFIX}.fields.startDate`) + ' *'}
                  rules={startDateRules}
                  minDate={dayjs()}
                  trigger={trigger}
                  disabled={isReadOnly}
                />
              </Box>
              <Box sx={{ minWidth: '300px' }}>
                <PVTimePicker
                  name="frecuency.time"
                  control={control}
                  label={t(`${TRANSLATION_PREFIX}.fields.time`) + ' *'}
                  rules={timePickerRules}
                  trigger={trigger}
                  disabled={isReadOnly}
                  referenceDate={watchedStartDate}
                />
              </Box>
            </Box>
          )}

          {freqType === 'WEEKLY' && (
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <FormControl sx={{ minWidth: 300 }} error={!!errors.frecuency?.daysOfWeek}>
                  <InputLabel id="days-label-weekly" shrink>
                    {t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`) + ' *'}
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
                          displayEmpty
                          value={field.value?.[0] || ''}
                          onChange={(e) => {
                            field.onChange([e.target.value]);
                            trigger('frecuency.daysOfWeek');
                            triggerRelatedValidations(getValues, trigger);
                          }}
                          input={
                            <OutlinedInput
                              label={t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)}
                              sx={inputStyleSx}
                              notched
                            />
                          }
                          renderValue={(selected) =>
                            selected ? (
                              t(`common.days.${selected}`)
                            ) : (
                              <span style={{ color: '#9e9e9e' }}>
                                {t(`${TRANSLATION_PREFIX}.helpers.selectDay`)}
                              </span>
                            )
                          }
                          error={!!fieldState.error}
                          disabled={isReadOnly}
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

          {freqType === 'MONTHLY' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ minWidth: '300px' }}>
                  <PVTextField
                    name="frecuency.monthDay"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.dayOfMonth`) + ' *'}
                    placeholder={t(`${TRANSLATION_PREFIX}.fields.dayOfMonth`)}
                    type="number"
                    rules={{
                      required: t('common.required_field'),
                      min: { value: 1, message: 'Min 1' },
                      max: { value: 31, message: 'Max 31' },
                    }}
                    muiProps={{
                      InputProps: {
                        sx: inputStyleSx,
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
                          triggerRelatedValidations(getValues, trigger);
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

              {renderDatePickers(false)}
            </Box>
          )}

          {freqType === 'CUSTOM' && (
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <FormControl
                  sx={{ minWidth: 300, maxWidth: 300 }}
                  error={!!errors.frecuency?.daysOfWeek}
                >
                  <InputLabel id="days-label" shrink>
                    {t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`) + ' *'}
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
                            triggerRelatedValidations(getValues, trigger);
                          }}
                          onBlur={field.onBlur}
                          labelId="days-label"
                          multiple
                          displayEmpty
                          input={
                            <OutlinedInput
                              label={t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)}
                              sx={inputStyleSx}
                              notched
                            />
                          }
                          error={!!fieldState.error}
                          disabled={isReadOnly}
                          renderValue={(selected) =>
                            selected.length === 0 ? (
                              <span style={{ color: '#9e9e9e' }}>
                                {t(`${TRANSLATION_PREFIX}.helpers.selectDays`)}
                              </span>
                            ) : (
                              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                {selected.map((value) => (
                                  <Chip
                                    key={value}
                                    label={t(`common.days.${value}`)}
                                    size="small"
                                  />
                                ))}
                              </Box>
                            )
                          }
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
