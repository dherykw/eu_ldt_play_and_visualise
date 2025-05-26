import React from 'react';
import {
  TextField,
  TextFieldProps as MTP,
  InputProps as MuiInputProps,
  SxProps,
  Theme,
} from '@mui/material';
import {
  Controller,
  Control,
  FieldValues,
  Path,
  RegisterOptions as RHFRO,
  PathValue,
} from 'react-hook-form';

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
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  name: TN;
  control: Control<TF>;
  label: string;
  rules?: CtrlR<TF, TN>;
  type?: React.HTMLInputTypeAttribute;
  defVal?: PathValue<TF, TN>;
  muiProps?: ExplicitMuiProps;
}

function ControlledTextField<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  rules,
  type,
  defVal,
  muiProps,
}: Props<TF, TN>): React.ReactElement {
  const { variant, size, color, disabled, multiline, rows, InputProps, sx } = muiProps || {};

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defVal}
      render={({ field, fieldState }) => (
        <TextField
          name={field.name}
          value={field.value ?? ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
          inputRef={field.ref}
          label={label}
          type={type}
          fullWidth
          margin="dense"
          error={!!fieldState.error}
          helperText={fieldState.error?.message || ' '}
          variant={variant}
          size={size}
          color={color}
          disabled={disabled}
          multiline={multiline}
          rows={rows}
          InputProps={InputProps}
          sx={sx}
        />
      )}
    />
  );
}

ControlledTextField.defaultProps = {
  rules: {},
  type: 'text',
  defVal: undefined, // `undefined` allows useForm's defaultValues to take precedence.
  muiProps: {},
};

export default ControlledTextField;
