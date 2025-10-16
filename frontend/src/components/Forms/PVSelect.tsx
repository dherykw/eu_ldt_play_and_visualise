import { useTranslation } from 'react-i18next';
import { ExpandMore } from '@mui/icons-material';
import { Autocomplete, AutocompleteProps, TextField, TextFieldProps } from '@mui/material';
import React from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions,
} from 'react-hook-form';

interface PVSelectOption {
  value: string;
  label: string;
}

interface Props<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly options: PVSelectOption[];
  readonly rules?: RegisterOptions<TF, TN>;
  readonly defaultValue?: PathValue<TF, TN>;
  readonly textFieldProps?: TextFieldProps;
  readonly autocompleteProps?: Partial<AutocompleteProps<PVSelectOption, false, false, false>>;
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
  const { t } = useTranslation();

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <Autocomplete
          // disablePortal
          options={options}
          noOptionsText={t('common.noOptions')}
          getOptionLabel={(option) => option.label}
          popupIcon={<ExpandMore />}
          renderInput={(params) => (
            <TextField
              {...params}
              label={label}
              margin="none"
              fullWidth={textFieldProps?.fullWidth}
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
              variant={textFieldProps?.variant}
              size={textFieldProps?.size}
              color={textFieldProps?.color}
              disabled={textFieldProps?.disabled}
              placeholder={textFieldProps?.placeholder}
              slotProps={{
                input: {
                  ...params.InputProps,
                },
                inputLabel: {
                  shrink: true,
                },
              }}
              sx={{
                '& .MuiInputBase-root': {
                  height: '56px',
                  paddingRight: '14px',
                  paddingLeft: '10px',
                  boxSizing: 'border-box',
                  backgroundColor: 'white',
                },
                '& .MuiInputBase-input': {
                  paddingLeft: '40px',
                  lineHeight: '44px',
                  height: '44px',
                  boxSizing: 'border-box',
                  backgroundColor: 'white',
                },
              }}
            />
          )}
          onChange={(_, value) => field.onChange(value?.value ?? null)}
          onBlur={field.onBlur}
          value={options.find((option) => option.value === field.value) ?? null}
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
