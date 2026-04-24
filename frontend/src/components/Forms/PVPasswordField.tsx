// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { IconButton, InputAdornment, SxProps, TextFieldProps as MTP, Theme } from '@mui/material';
import React, { useRef, useState } from 'react';
import { Control, FieldValues, Path, PathValue, RegisterOptions as RHFRO } from 'react-hook-form';
import PVTextField from './PVTextField';

type BaseR<TF extends FieldValues, TN extends Path<TF>> = RHFRO<TF, TN>;
type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<BaseR<TF, TN>, 'disabled'>;

interface ExplicitMuiProps {
  variant?: MTP['variant'];
  size?: MTP['size'];
  color?: MTP['color'];
  disabled?: MTP['disabled'];
  multiline?: MTP['multiline'];
  rows?: MTP['rows'];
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
  readonly validateSpecialCharacters?: boolean;
}

function PVPasswordField<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  rules,
  defVal,
  muiProps,
  onChange,
  placeholder,
  validateSpecialCharacters = false,
}: Props<TF, TN>): React.ReactElement {
  const [showPassword, setShowPassword] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleToggleVisibility = () => {
    const cursorPosition = inputRef.current?.selectionStart ?? 0;
    setShowPassword(!showPassword);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(cursorPosition, cursorPosition);
      }
    }, 0);
  };

  const { sx, ...restMuiProps } = muiProps ?? {};

  const enhancedMuiProps = {
    ...restMuiProps,
    sx: {
      ...sx,
      '& input[type="password"]::-ms-reveal, & input[type="text"]::-ms-reveal': {
        display: 'none',
      },
      '& input[type="password"]::-ms-clear, & input[type="text"]::-ms-clear': {
        display: 'none',
      },
      '& input::-webkit-credentials-auto-fill-button': {
        visibility: 'hidden',
        position: 'absolute',
        right: 0,
      },
    },
    InputProps: {
      endAdornment: (
        <InputAdornment position="end">
          <IconButton
            onClick={handleToggleVisibility}
            onMouseDown={(e) => e.preventDefault()}
            edge="end"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? <Visibility /> : <VisibilityOff />}
          </IconButton>
        </InputAdornment>
      ),
      inputProps: {
        ref: inputRef,
        autoComplete: 'new-password',
      },
    },
  };

  return (
    <PVTextField
      name={name}
      control={control}
      label={label}
      rules={rules}
      type={showPassword ? 'text' : 'password'}
      defVal={defVal}
      muiProps={enhancedMuiProps}
      onChange={onChange}
      placeholder={placeholder}
      validateSpecialCharacters={validateSpecialCharacters}
    />
  );
}

PVPasswordField.defaultProps = {
  rules: {},
  defVal: undefined,
  muiProps: {},
  onChange: undefined,
  placeholder: undefined,
  validateSpecialCharacters: false,
};

export default PVPasswordField;
