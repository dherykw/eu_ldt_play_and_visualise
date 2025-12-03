// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import {
  Controller,
  Control,
  FieldValues,
  Path,
  RegisterOptions,
  UseFormTrigger,
} from 'react-hook-form';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/es';

interface PVTimePickerProps<T extends FieldValues> {
  readonly name: Path<T>;
  readonly control: Control<T>;
  readonly label: string;
  readonly rules?: RegisterOptions<T, Path<T>>;
  readonly disabled?: boolean;
  readonly ampm?: boolean;
  readonly trigger?: UseFormTrigger<T>;
}

function PVTimePicker<T extends FieldValues>({
  name,
  control,
  label,
  rules,
  disabled,
  ampm,
  trigger,
}: PVTimePickerProps<T>): React.ReactElement {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field: { onChange, value, ref, ...fieldProps }, fieldState: { error } }) => (
          <TimePicker
            // eslint-disable-next-line react/jsx-props-no-spreading
            {...fieldProps}
            label={label}
            value={value ? dayjs(value) : null}
            onChange={(newValue: Dayjs | null) => {
              onChange(newValue ? newValue.toISOString() : null);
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
              },
            }}
          />
        )}
      />
    </LocalizationProvider>
  );
}

PVTimePicker.defaultProps = {
  rules: undefined,
  disabled: false,
  ampm: false,
  trigger: undefined,
};

export default PVTimePicker;
