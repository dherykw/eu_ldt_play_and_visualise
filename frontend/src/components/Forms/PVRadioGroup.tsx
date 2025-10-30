// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import {
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
  RadioGroupProps,
  SxProps,
  Theme,
  Typography,
} from '@mui/material';
import React from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions as RHFRO,
} from 'react-hook-form';

type BaseR<TF extends FieldValues, TN extends Path<TF>> = RHFRO<TF, TN>;
type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<BaseR<TF, TN>, 'disabled'>;

export interface RadioOption {
  label: string;
  value: string | number;
  disabled?: boolean;
  sx?: SxProps<Theme>;
}

interface ExplicitMuiProps {
  row?: RadioGroupProps['row'];
  size?: 'small' | 'medium';
  color?: 'primary' | 'secondary' | 'default';
  disabled?: boolean;
  sx?: SxProps<Theme>;
  label?: {
    sx?: SxProps<Theme>;
  };
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly options: RadioOption[];
  readonly rules?: CtrlR<TF, TN>;
  readonly defVal?: PathValue<TF, TN>;
  readonly muiProps?: ExplicitMuiProps;
  readonly onChange?: (value: string) => void;
}

function PVRadioGroup<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  options,
  rules,
  defVal,
  muiProps,
  onChange,
}: Props<TF, TN>): React.ReactElement {
  const { row, size, color, disabled, sx } = muiProps ?? {};

  const labelId = `${name}-label`;
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defVal}
      render={({ field, fieldState }) => (
        <FormControl component="fieldset" sx={sx} error={!!fieldState.error} disabled={disabled}>
          <FormLabel component="legend" id={labelId} sx={muiProps?.label?.sx}>
            {label}
          </FormLabel>
          <RadioGroup
            aria-labelledby={labelId}
            name={field.name}
            value={field.value ?? ''}
            onBlur={field.onBlur}
            onChange={(event) => {
              field.onChange(event);
              if (onChange) {
                onChange(event.target.value);
              }
            }}
            row={row}
          >
            {options.map((option) => (
              <FormControlLabel
                key={option.value}
                value={option.value}
                label={<Typography sx={option.sx}>{option.label}</Typography>}
                disabled={option.disabled}
                control={<Radio size={size} color={color} />}
              />
            ))}
          </RadioGroup>
          {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
        </FormControl>
      )}
    />
  );
}

PVRadioGroup.defaultProps = {
  rules: {},
  defVal: undefined,
  muiProps: {
    row: true,
  },
  onChange: undefined,
};

export default PVRadioGroup;
