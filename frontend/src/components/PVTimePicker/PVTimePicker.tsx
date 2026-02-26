// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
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
import { inputStyleSx } from '../../assets/styles/ComponentStyles';

interface PVTimePickerProps<T extends FieldValues> {
  readonly name: Path<T>;
  readonly control: Control<T>;
  readonly label: string;
  readonly rules?: RegisterOptions<T, Path<T>>;
  readonly disabled?: boolean;
  readonly ampm?: boolean;
  readonly trigger?: UseFormTrigger<T>;
  readonly referenceDate?: string | null;
}

function PVTimePicker<T extends FieldValues>({
  name,
  control,
  label,
  rules,
  disabled,
  ampm,
  trigger,
  referenceDate,
}: PVTimePickerProps<T>): React.ReactElement {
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
          const getTimeValue = () => {
            if (!value) return null;
            const timeValue = dayjs(value);
            if (referenceDate) {
              const refDate = dayjs(referenceDate);
              return refDate
                .hour(timeValue.hour())
                .minute(timeValue.minute())
                .second(timeValue.second());
            }
            return timeValue;
          };

          return (
            <TimePicker
              // eslint-disable-next-line react/jsx-props-no-spreading
              {...fieldProps}
              label={label}
              value={getTimeValue()}
              onChange={(newValue: Dayjs | null) => {
                if (newValue) {
                  const baseDate = referenceDate ? dayjs(referenceDate) : dayjs();
                  const combined = baseDate
                    .hour(newValue.hour())
                    .minute(newValue.minute())
                    .second(newValue.second());
                  onChange(combined.toISOString());
                } else {
                  onChange(null);
                }
              }}
              onClose={() => {
                onBlur();
                if (trigger) {
                  trigger(name);
                }
              }}
              disabled={disabled}
              ampm={ampm}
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
              }}
            />
          );
        }}
      />
    </LocalizationProvider>
  );
}

PVTimePicker.defaultProps = {
  rules: undefined,
  disabled: false,
  ampm: false,
  trigger: undefined,
  referenceDate: undefined,
};

export default PVTimePicker;
