// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { FormControlLabel, SxProps, Theme } from '@mui/material';
import React from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions as RHFRO,
} from 'react-hook-form';
import { toBool } from '../../utils/mapLayerUtils';
import CustomSwitch from '../CustomSwitch';

type BaseR<TF extends FieldValues, TN extends Path<TF>> = RHFRO<TF, TN>;

type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<BaseR<TF, TN>, 'disabled'>;

interface ExplicitMuiProps {
  disabled?: boolean;
  sx?: SxProps<Theme>;
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly rules?: CtrlR<TF, TN>;
  readonly defVal?: PathValue<TF, TN>;
  readonly muiProps?: ExplicitMuiProps;
  readonly onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function PVSwitch<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  rules,
  defVal,
  muiProps,
  onChange,
}: Props<TF, TN>): React.ReactElement {
  const { disabled, sx } = muiProps ?? {};

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defVal}
      render={({ field }) => {
        const value = toBool(field.value);
        const switchControl = (
          <CustomSwitch
            name={field.name}
            checked={value}
            onChange={(event) => {
              field.onChange(event.target.checked ? 'true' : 'false');
              if (onChange) {
                onChange(event);
              }
            }}
            onBlur={field.onBlur}
            disabled={disabled}
            slotProps={{
              input: {
                ref: field.ref,
              },
            }}
          />
        );
        return (
          <FormControlLabel
            control={switchControl}
            label={label}
            sx={{
              ...sx,
              '.MuiFormControlLabel-label': {
                marginLeft: 2,
              },
            }}
          />
        );
      }}
    />
  );
}

PVSwitch.defaultProps = {
  rules: {},
  defVal: false,
  muiProps: {},
  onChange: undefined,
};

export default PVSwitch;
