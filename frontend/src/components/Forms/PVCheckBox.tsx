// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
/* eslint-disable react/jsx-wrap-multilines */
import {
  Checkbox,
  CheckboxProps,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  SxProps,
  Theme,
  Typography as MuiTypography,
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

interface ExplicitMuiProps {
  size?: CheckboxProps['size'];
  color?: CheckboxProps['color'];
  disabled?: CheckboxProps['disabled'];
  sx?: SxProps<Theme>;
  formLabel?: {
    sx?: SxProps<Theme>;
  };
  label?: {
    sx?: SxProps<Theme>;
  };
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly formLabel?: string;
  readonly rules?: CtrlR<TF, TN>;
  readonly defVal?: PathValue<TF, TN>;
  readonly muiProps?: ExplicitMuiProps;
  readonly onChange?: (isChecked: boolean) => void;
}

function PVCheckBox<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  formLabel,
  rules,
  defVal,
  muiProps,
  onChange,
}: Props<TF, TN>): React.ReactElement {
  const { size, color, disabled, sx } = muiProps ?? {};

  const styledLabel = <MuiTypography sx={muiProps?.label?.sx}>{label}</MuiTypography>;

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defVal}
      render={({ field, fieldState }) => (
        <FormControl component="fieldset" error={!!fieldState.error} disabled={disabled} sx={sx}>
          {formLabel && (
            <FormLabel component="legend" sx={muiProps?.formLabel?.sx}>
              {formLabel}
            </FormLabel>
          )}
          <FormControlLabel
            label={styledLabel}
            control={
              <Checkbox
                checked={!!field.value}
                onBlur={field.onBlur}
                onChange={(e) => {
                  field.onChange(e.target.checked);
                  if (onChange) {
                    onChange(e.target.checked);
                  }
                }}
                ref={field.ref}
                size={size}
                color={color}
              />
            }
          />
          {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
        </FormControl>
      )}
    />
  );
}

PVCheckBox.defaultProps = {
  rules: {},
  defVal: false,
  muiProps: {},
  onChange: undefined,
  formLabel: undefined,
};

export default PVCheckBox;
