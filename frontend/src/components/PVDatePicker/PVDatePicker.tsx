// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/es';
import React from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  RegisterOptions,
  UseFormTrigger,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { inputStyleSx } from '../../assets/styles/ComponentStyles';

interface PVDatePickerProps<T extends FieldValues> {
  readonly name: Path<T>;
  readonly control: Control<T>;
  readonly label: string;
  readonly rules?: RegisterOptions<T, Path<T>>;
  readonly minDate?: Dayjs;
  readonly maxDate?: Dayjs;
  readonly disabled?: boolean;
  readonly trigger?: UseFormTrigger<T>;
}

function PVDatePicker<T extends FieldValues>({
  name,
  control,
  label,
  rules,
  minDate,
  maxDate,
  disabled,
  trigger,
}: PVDatePickerProps<T>): React.ReactElement {
  const { t } = useTranslation();
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({
          field: { onChange, value, ref, onBlur, ...fieldProps },
          fieldState: { error },
        }) => {
          return (
            <DatePicker
              // eslint-disable-next-line react/jsx-props-no-spreading
              {...fieldProps}
              label={label}
              value={value ? dayjs(value) : null}
              onChange={(newValue: Dayjs | null) => {
                onChange(newValue ? newValue.toISOString() : null);
              }}
              onClose={() => {
                onBlur();
                if (trigger) {
                  trigger(name);
                }
              }}
              minDate={minDate}
              maxDate={maxDate}
              disabled={disabled}
              slotProps={{
                textField: {
                  error: !!error,
                  helperText: error?.message,
                  fullWidth: true,
                  inputRef: ref,
                  variant: 'outlined',
                  onBlur: () => {
                    onBlur();
                  },
                  InputLabelProps: { shrink: true },
                  InputProps: { sx: inputStyleSx },
                },
                actionBar: {
                  actions: ['clear'],
                  sx: { '& .MuiButton-root': { textTransform: 'none', fontWeight: 700 } },
                },
                desktopPaper: {
                  sx: { borderRadius: '16px' },
                },
                day: {
                  sx: { borderRadius: '4px' },
                },
              }}
              localeText={{
                clearButtonLabel: t('common.clear'),
              }}
            />
          );
        }}
      />
    </LocalizationProvider>
  );
}

PVDatePicker.defaultProps = {
  rules: undefined,
  minDate: undefined,
  maxDate: undefined,
  disabled: false,
  trigger: undefined,
};

export default PVDatePicker;
