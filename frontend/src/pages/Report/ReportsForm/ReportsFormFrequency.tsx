// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
/* eslint-disable operator-linebreak */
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

interface ReportsFormFrequencyProps {
  readonly control: Control<ReportsFormData>;
  readonly getValues: UseFormGetValues<ReportsFormData>;
  readonly trigger: UseFormTrigger<ReportsFormData>;
  readonly frequency: string;
  readonly watchedStartDate: string | null;
  readonly watchedMonthDay: number | string;
}

function ReportsFormFrequency({
  control,
  getValues,
  trigger,
  frequency,
  watchedStartDate,
  watchedMonthDay,
}: ReportsFormFrequencyProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';

  const { errors, isSubmitted } = useFormState({ control });

  const monthDayValue = Number(watchedMonthDay);
  const endDateMinDate = watchedStartDate ? dayjs(watchedStartDate) : dayjs();

  useEffect(() => {
    if (isSubmitted) {
      trigger();
    }
  }, [frequency, isSubmitted, trigger]);

  const validateTime = (val: unknown) => {
    if (!val) return t('common.required_field');

    const timeVal = val as string;
    const startDate = getValues('schedule.startDate');

    if (!startDate) return true;

    const isToday = dayjs(startDate).isSame(dayjs(), 'day');

    if (isToday) {
      const timeObj = dayjs(timeVal);
      const now = dayjs();

      const selectedDateTime = dayjs(startDate)
        .hour(timeObj.hour())
        .minute(timeObj.minute())
        .second(0);

      if (selectedDateTime.isBefore(now, 'minute')) {
        return t(`${TRANSLATION_PREFIX}.errors.timeInPast`);
      }
    }
    return true;
  };

  return (
    <Accordion className="accordion-style" defaultExpanded sx={{ mt: 2 }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography>{t(`${TRANSLATION_PREFIX}.sections.frequency`)}</Typography>
      </AccordionSummary>
      <Box sx={{ padding: '16px' }}>
        <FormControl component="fieldset" sx={{ mb: 1, width: '100%' }}>
          <FormLabel component="legend">{t(`${TRANSLATION_PREFIX}.fields.frequency`)}</FormLabel>
          <Controller
            name="frecuency"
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
                />
                <FormControlLabel
                  value="WEEKLY"
                  control={<Radio />}
                  label={t(`${TRANSLATION_PREFIX}.frequency.weekly`)}
                />
                <FormControlLabel
                  value="MONTHLY"
                  control={<Radio />}
                  label={t(`${TRANSLATION_PREFIX}.frequency.monthly`)}
                />
                <FormControlLabel
                  value="CUSTOM"
                  control={<Radio />}
                  label={t(`${TRANSLATION_PREFIX}.frequency.custom`)}
                />
              </RadioGroup>
            )}
          />
        </FormControl>

        <Box sx={{ mt: 1, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {frequency === 'ONE_TIME' && (
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ minWidth: '300px' }}>
                <PVDatePicker
                  name="schedule.startDate"
                  control={control}
                  label={t(`${TRANSLATION_PREFIX}.fields.startDate`)}
                  rules={{ required: t('common.required_field') }}
                  minDate={dayjs()}
                  trigger={trigger}
                />
              </Box>
              <Box sx={{ minWidth: '200px' }}>
                <PVTimePicker
                  name="schedule.time"
                  control={control}
                  label={t(`${TRANSLATION_PREFIX}.fields.time`)}
                  rules={{
                    required: t('common.required_field'),
                    validate: validateTime,
                  }}
                  trigger={trigger}
                />
              </Box>
            </Box>
          )}

          {frequency === 'WEEKLY' && (
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <FormControl sx={{ minWidth: 250 }} error={!!errors.schedule?.daysOfWeek}>
                  <InputLabel id="days-label-weekly">
                    {t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)}
                  </InputLabel>
                  <Controller
                    name="schedule.daysOfWeek"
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
                            trigger('schedule.daysOfWeek');
                          }}
                          input={
                            <OutlinedInput label={t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)} />
                          }
                          error={!!fieldState.error}
                        >
                          {['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].map((day) => (
                            <MenuItem key={day} value={day}>
                              {t(`common.days.${day}`)}
                            </MenuItem>
                          ))}
                        </Select>
                        <FormHelperText error={!!fieldState.error}>
                          {fieldState.error
                            ? fieldState.error.message
                            : t(`${TRANSLATION_PREFIX}.helpers.selectDays`)}
                        </FormHelperText>
                      </>
                    )}
                  />
                </FormControl>

                <Box sx={{ minWidth: 200 }}>
                  <PVTimePicker
                    name="schedule.time"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.time`)}
                    rules={{
                      required: t('common.required_field'),
                      validate: validateTime,
                    }}
                    trigger={trigger}
                  />
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
                  <PVDatePicker
                    name="schedule.startDate"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.startDate`)}
                    rules={{ required: t('common.required_field') }}
                    minDate={dayjs()}
                    trigger={trigger}
                  />
                </Box>
                <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
                  <PVDatePicker
                    name="schedule.endDate"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.endDate`)}
                    rules={{
                      required: t('common.required_field'),
                      validate: (val: unknown) => {
                        const start = getValues('schedule.startDate');
                        if (
                          val &&
                          typeof val === 'string' &&
                          start &&
                          dayjs(val).isBefore(dayjs(start))
                        ) {
                          return t(`${TRANSLATION_PREFIX}.errors.endDateBeforeStart`);
                        }
                        return true;
                      },
                    }}
                    minDate={endDateMinDate}
                    trigger={trigger}
                  />
                </Box>
              </Box>
            </Box>
          )}

          {frequency === 'MONTHLY' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ minWidth: '150px' }}>
                  <PVTextField
                    name="schedule.monthDay"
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
                    }}
                  />
                </Box>

                <Box sx={{ minWidth: '200px' }}>
                  <PVTimePicker
                    name="schedule.time"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.time`)}
                    rules={{
                      required: t('common.required_field'),
                      validate: validateTime,
                    }}
                    trigger={trigger}
                  />
                </Box>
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
                    name="schedule.monthlyStrategy"
                    control={control}
                    defaultValue="SKIP"
                    render={({ field }) => (
                      <RadioGroup
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                      >
                        <FormControlLabel
                          value="LAST_DAY"
                          control={<Radio size="small" />}
                          label={t(`${TRANSLATION_PREFIX}.frequency.moveToLastDay`)}
                        />
                        <FormControlLabel
                          value="SKIP"
                          control={<Radio size="small" />}
                          label={t(`${TRANSLATION_PREFIX}.frequency.skipShortMonths`)}
                        />
                      </RadioGroup>
                    )}
                  />
                </FormControl>
              )}

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
                  <PVDatePicker
                    name="schedule.startDate"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.startDate`)}
                    rules={{ required: t('common.required_field') }}
                    minDate={dayjs()}
                    trigger={trigger}
                  />
                </Box>
                <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
                  <PVDatePicker
                    name="schedule.endDate"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.endDate`)}
                    rules={{
                      required: t('common.required_field'),
                      validate: (val: unknown) => {
                        const start = getValues('schedule.startDate');
                        if (
                          val &&
                          typeof val === 'string' &&
                          start &&
                          dayjs(val).isBefore(dayjs(start))
                        ) {
                          return t(`${TRANSLATION_PREFIX}.errors.endDateBeforeStart`);
                        }
                        return true;
                      },
                    }}
                    minDate={endDateMinDate}
                    trigger={trigger}
                  />
                </Box>
              </Box>
            </Box>
          )}

          {frequency === 'CUSTOM' && (
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <FormControl sx={{ minWidth: 250 }} error={!!errors.schedule?.daysOfWeek}>
                  <InputLabel id="days-label">
                    {t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)}
                  </InputLabel>
                  <Controller
                    name="schedule.daysOfWeek"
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
                            trigger('schedule.daysOfWeek');
                          }}
                          onBlur={field.onBlur}
                          labelId="days-label"
                          multiple
                          input={
                            <OutlinedInput label={t(`${TRANSLATION_PREFIX}.fields.daysOfWeek`)} />
                          }
                          error={!!fieldState.error}
                          renderValue={(selected) => (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                              {selected.map((value) => (
                                <Chip key={value} label={t(`common.days.${value}`)} size="small" />
                              ))}
                            </Box>
                          )}
                        >
                          {['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].map((day) => (
                            <MenuItem key={day} value={day}>
                              {t(`common.days.${day}`)}
                            </MenuItem>
                          ))}
                        </Select>
                        <FormHelperText error={!!fieldState.error}>
                          {fieldState.error
                            ? fieldState.error.message
                            : t(`${TRANSLATION_PREFIX}.helpers.selectDays`)}
                        </FormHelperText>
                      </>
                    )}
                  />
                </FormControl>

                <Box sx={{ minWidth: 200 }}>
                  <PVTimePicker
                    name="schedule.time"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.time`)}
                    rules={{
                      required: t('common.required_field'),
                      validate: validateTime,
                    }}
                    trigger={trigger}
                  />
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
                  <PVDatePicker
                    name="schedule.startDate"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.startDate`)}
                    rules={{ required: t('common.required_field') }}
                    minDate={dayjs()}
                    trigger={trigger}
                  />
                </Box>

                <Box sx={{ maxWidth: '300px', minWidth: '250px' }}>
                  <PVDatePicker
                    name="schedule.endDate"
                    control={control}
                    label={t(`${TRANSLATION_PREFIX}.fields.endDate`)}
                    rules={{
                      validate: (val: unknown) => {
                        const start = getValues('schedule.startDate');
                        if (
                          val &&
                          typeof val === 'string' &&
                          start &&
                          dayjs(val).isBefore(dayjs(start))
                        ) {
                          return t(`${TRANSLATION_PREFIX}.errors.endDateBeforeStart`);
                        }
                        return true;
                      },
                    }}
                    minDate={endDateMinDate}
                    trigger={trigger}
                  />
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </Accordion>
  );
}

export default ReportsFormFrequency;
