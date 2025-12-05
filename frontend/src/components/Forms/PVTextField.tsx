// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import {
  TextFieldProps as MTP,
  InputProps as MuiInputProps,
  SxProps,
  TextField,
  Theme,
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
import { useTranslation } from 'react-i18next';
import noSpecialCharacters from './validations/noSpecialCharacters';

type BaseR<TF extends FieldValues, TN extends Path<TF>> = RHFRO<TF, TN>;

type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<BaseR<TF, TN>, 'disabled'>;

interface ExplicitMuiProps {
  variant?: MTP['variant'];
  size?: MTP['size'];
  color?: MTP['color'];
  disabled?: MTP['disabled'];
  multiline?: MTP['multiline'];
  rows?: MTP['rows'];
  InputProps?: Partial<MuiInputProps>;
  sx?: SxProps<Theme>;
  placeholder?: string;
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly rules?: CtrlR<TF, TN>;
  readonly type?: React.HTMLInputTypeAttribute;
  readonly defVal?: PathValue<TF, TN>;
  readonly muiProps?: ExplicitMuiProps;
  readonly onChange?: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  readonly placeholder?: string;
  readonly validateSpecialCharacters?: boolean;
}

function PVTextField<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  rules,
  type,
  defVal,
  muiProps,
  onChange,
  placeholder,
  validateSpecialCharacters = false,
}: Props<TF, TN>): React.ReactElement {
  const { t } = useTranslation();
  const { variant, size, color, disabled, multiline, rows, InputProps, sx } = muiProps ?? {};

  const defaultSx = { margin: 0, ...sx };

  const enhancedRules = React.useMemo(() => {
    if (!validateSpecialCharacters) {
      return rules;
    }

    const originalValidate = rules?.validate;

    return {
      ...rules,
      validate: async (value: PathValue<TF, TN>, formValues: TF) => {
        const stringValue = value === null || value === undefined ? '' : String(value);

        if (!noSpecialCharacters(stringValue)) {
          return t('common.invalid_characters');
        }

        if (originalValidate) {
          if (typeof originalValidate === 'function') {
            const result = await originalValidate(value, formValues);
            return result;
          }

          const validators = originalValidate as Record<
            string,
            (v: PathValue<TF, TN>, fv: TF) => Promise<string | boolean> | string | boolean
          >;
          for (const key of Object.keys(validators)) {
            const result = await validators[key](value, formValues);
            if (result !== true && result !== undefined) {
              return result as string;
            }
          }
        }

        return true;
      },
    };
  }, [rules, validateSpecialCharacters, t]);

  return (
    <Controller
      name={name}
      control={control}
      rules={enhancedRules}
      defaultValue={type === 'color' && defVal === '' ? undefined : defVal}
      render={({ field, fieldState }) => (
        <TextField
          name={field.name}
          value={field.value ?? ''}
          onChange={(event) => {
            const targetValue = event.target.value;
            const newValue = type === 'color' && targetValue === '' ? undefined : targetValue;
            field.onChange(newValue);
            if (onChange) {
              onChange(event);
            }
          }}
          onBlur={field.onBlur}
          inputRef={field.ref}
          label={label}
          type={type}
          fullWidth
          margin="none"
          error={!!fieldState.error}
          helperText={fieldState.error?.message}
          variant={variant}
          size={size}
          color={color}
          disabled={disabled}
          multiline={multiline}
          rows={rows}
          placeholder={placeholder ?? label}
          sx={defaultSx}
          slotProps={{
            input: InputProps,
            inputLabel: {
              shrink: true,
            },
          }}
        />
      )}
    />
  );
}

PVTextField.defaultProps = {
  rules: {},
  type: 'text',
  defVal: undefined,
  muiProps: {},
  onChange: undefined,
  placeholder: undefined,
  validateSpecialCharacters: false,
};

export default PVTextField;
