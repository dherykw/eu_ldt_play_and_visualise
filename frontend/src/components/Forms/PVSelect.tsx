import React from 'react';
import { TextField, Autocomplete, AutocompleteProps, TextFieldProps } from '@mui/material';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  RegisterOptions,
  PathValue,
} from 'react-hook-form';

interface PVSelectOption {
  value: string;
  label: string;
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  name: TN;
  control: Control<TF>;
  label: string;
  options: PVSelectOption[];
  rules?: RegisterOptions<TF, TN>;
  defaultValue?: PathValue<TF, TN>;
  textFieldProps?: TextFieldProps;
  autocompleteProps?: AutocompleteProps<PVSelectOption, false, false, false>;
}

function PVSelect<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  options,
  rules,
  defaultValue,
  textFieldProps,
  autocompleteProps,
}: Props<TF, TN>): React.ReactElement {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <Autocomplete
          disablePortal
          options={options}
          getOptionLabel={(option) => option.label}
          renderInput={(params) => (
            <TextField
              {...params}
              label={label}
              margin="dense"
              fullWidth={textFieldProps?.fullWidth}
              error={!!fieldState.error}
              helperText={fieldState.error?.message || ' '}
              variant={textFieldProps?.variant}
              size={textFieldProps?.size}
              color={textFieldProps?.color}
              disabled={textFieldProps?.disabled}
              placeholder={textFieldProps?.placeholder}
              slotProps={{
                input: {
                  ...params.InputProps,
                },
              }}
            />
          )}
          onChange={(_, value) => field.onChange(value?.value || null)}
          onBlur={field.onBlur}
          value={options.find((option) => option.value === field.value) || null}
          disabled={autocompleteProps?.disabled}
        />
      )}
    />
  );
}

PVSelect.defaultProps = {
  rules: {},
  defaultValue: undefined,
  textFieldProps: {},
  autocompleteProps: {},
};

export default PVSelect;
