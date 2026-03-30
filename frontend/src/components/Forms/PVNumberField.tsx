// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  TextFieldProps as MTP,
  InputProps as MuiInputProps,
  SxProps,
  TextField,
  Theme,
  IconButton,
  InputAdornment,
  Stack,
} from '@mui/material';
import { ArrowDropUp, ArrowDropDown } from '@mui/icons-material';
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
  variant?: MTP['variant'];
  size?: MTP['size'];
  color?: MTP['color'];
  disabled?: MTP['disabled'];
  InputProps?: Partial<MuiInputProps>;
  sx?: SxProps<Theme>;
  placeholder?: string;
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly rules?: CtrlR<TF, TN>;
  readonly defVal?: PathValue<TF, TN>;
  readonly muiProps?: ExplicitMuiProps;
  readonly onChange?: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  readonly placeholder?: string;
}

function isValidPartialNumber(value: string): boolean {
  if (value === '' || value === '-' || value === '+') return true;
  if (value.length > 15) return false;

  const hasSign = value.startsWith('+') || value.startsWith('-');
  const numberPart = hasSign ? value.slice(1) : value;
  const parts = numberPart.split('.');

  if (parts.length > 2) return false;
  return parts.every((part) => part === '' || /^\d+$/.test(part));
}

function isPartialNumberState(value: string): boolean {
  if (value === '' || value === '-' || value === '+') return true;
  if (value.endsWith('.')) return true;
  if (value.length > 15) return false;
  if (/^[+-]?\d+$/.test(value)) return true;
  return false;
}

function cleanPastedText(text: string): string {
  let cleaned = text.replace(/[^0-9+.-]/g, '');
  if (!isValidPartialNumber(cleaned)) {
    cleaned = cleaned.replace(/[+-]/g, '').replace(/\./g, '');
  }
  return cleaned;
}

const spinbuttonStyles = {
  '& .MuiInputBase-root:not(:hover) .spinbutton-controls': {
    opacity: 0,
  },
  '& .MuiInputBase-root:hover .spinbutton-controls': {
    opacity: 1,
  },
};

function PVNumberField<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  rules,
  defVal,
  muiProps,
  onChange,
  placeholder,
}: Props<TF, TN>): React.ReactElement {
  const { variant, size, color, disabled, InputProps, sx } = muiProps ?? {};

  const defaultSx = { margin: 0, ...sx };

  const [userIsTyping, setUserIsTyping] = React.useState(false);

  const handleChange = React.useCallback(
    (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      field: { onChange: (value: string) => void },
    ) => {
      const newValue = event.target.value;

      if (isValidPartialNumber(newValue)) {
        setUserIsTyping(newValue !== '');
        field.onChange(newValue);
        onChange?.(event);
      }
    },
    [onChange],
  );

  const handleBlur = React.useCallback(
    (
      _event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
      field: { onBlur: () => void },
    ) => {
      setUserIsTyping(false);
      field.onBlur();
    },
    [],
  );

  const handlePaste = React.useCallback(
    (event: React.ClipboardEvent<HTMLDivElement>, field: { onChange: (value: string) => void }) => {
      event.preventDefault();
      const cleanedText = cleanPastedText(event.clipboardData.getData('text'));

      if (cleanedText && isValidPartialNumber(cleanedText)) {
        setUserIsTyping(true);
        const syntheticEvent = {
          target: { value: cleanedText },
        } as React.ChangeEvent<HTMLInputElement>;
        field.onChange(cleanedText);
        onChange?.(syntheticEvent);
      }
    },
    [onChange],
  );

  const handleStepChange = React.useCallback(
    (field: { onChange: (value: string) => void; value: string }, step: number) => {
      const currentNum = parseFloat(field.value) || 0;
      const formatted = String(currentNum + step);
      field.onChange(formatted);
      const syntheticEvent = {
        target: { value: formatted },
      } as React.ChangeEvent<HTMLInputElement>;
      onChange?.(syntheticEvent);
    },
    [onChange],
  );

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defVal}
      render={({ field, fieldState }) => {
        const currentValue = String(field.value ?? '');
        const isPartial = isPartialNumberState(currentValue);
        const shouldShowError = fieldState.error && !(userIsTyping && isPartial);
        const numericValue = parseFloat(currentValue) || 0;

        return (
          <TextField
            name={field.name}
            value={field.value ?? ''}
            onChange={(event) => handleChange(event, field)}
            onPaste={(event) => handlePaste(event, field)}
            onBlur={(event) => handleBlur(event, field)}
            inputRef={field.ref}
            label={label}
            type="text"
            fullWidth
            margin="none"
            error={!!shouldShowError}
            helperText={shouldShowError ? fieldState.error?.message : undefined}
            variant={variant}
            size={size}
            color={color}
            disabled={disabled}
            placeholder={placeholder ?? label}
            sx={{
              ...defaultSx,
              ...spinbuttonStyles,
            }}
            slotProps={{
              input: {
                ...InputProps,
                inputMode: 'numeric',
                inputProps: {
                  role: 'spinbutton',
                  'aria-valuenow': numericValue,
                  'aria-valuetext': currentValue,
                },
                endAdornment: (
                  <InputAdornment
                    position="end"
                    sx={{ marginLeft: 0 }}
                    className="spinbutton-controls"
                  >
                    <Stack direction="column" spacing={0} sx={{ gap: 0 }}>
                      {[
                        { label: 'increment', icon: ArrowDropUp, step: 1 },
                        { label: 'decrement', icon: ArrowDropDown, step: -1 },
                      ].map(({ label, icon: Icon, step }) => (
                        <IconButton
                          key={label}
                          aria-label={label}
                          size="small"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleStepChange(field, step);
                          }}
                          disabled={disabled}
                          sx={{
                            padding: 0,
                            margin: 0,
                            height: 16,
                            width: 20,
                            minWidth: 20,
                            borderRadius: 0,
                          }}
                          tabIndex={-1}
                        >
                          <Icon sx={{ fontSize: 16 }} />
                        </IconButton>
                      ))}
                    </Stack>
                  </InputAdornment>
                ),
              },
              inputLabel: {
                shrink: true,
              },
            }}
          />
        );
      }}
    />
  );
}

PVNumberField.defaultProps = {
  rules: {},
  defVal: undefined,
  muiProps: {},
  onChange: undefined,
  placeholder: undefined,
};

export default PVNumberField;
