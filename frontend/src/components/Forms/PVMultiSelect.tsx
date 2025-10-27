import { ExpandMore } from '@mui/icons-material';
import { Autocomplete, AutocompleteProps, Chip, TextField, TextFieldProps } from '@mui/material';
import React from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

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
  readonly autocompleteProps?: Partial<AutocompleteProps<PVSelectOption, true, false, false>>;
  readonly maxChips?: number;
}

function PVMultiSelect<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  options,
  rules,
  defaultValue,
  textFieldProps,
  autocompleteProps,
  maxChips = 1,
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
          multiple
          options={options}
          noOptionsText={t('common.noOptions')}
          getOptionLabel={(option) => option.label}
          popupIcon={<ExpandMore />}
          renderInput={(params) => (
            <TextField
              // eslint-disable-next-line react/jsx-props-no-spreading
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
                  maxHeight: '56px',
                  paddingRight: '14px',
                  paddingLeft: '10px',
                  boxSizing: 'border-box',
                  backgroundColor: 'white',
                  overflow: 'hidden',
                },
                '& .MuiInputBase-input': {
                  paddingLeft: '40px',
                  lineHeight: '44px',
                  height: '44px',
                  boxSizing: 'border-box',
                  backgroundColor: 'white',
                  overflow: 'hidden',
                },
                '& .MuiAutocomplete-inputRoot': {
                  flexWrap: 'nowrap',
                  maxWidth: '100%',
                },
                ...textFieldProps?.sx,
              }}
            />
          )}
          renderValue={(value, getItemProps) => {
            const visibleChips = value.slice(0, maxChips);
            const remainingCount = value.length - maxChips;

            return (
              <>
                {visibleChips.map((option, index) => {
                  const { key, ...itemProps } = getItemProps({ index });
                  return (
                    <Chip
                      key={key}
                      label={option.label}
                      // eslint-disable-next-line react/jsx-props-no-spreading
                      {...itemProps}
                      sx={{
                        maxWidth: '150px',
                        textOverflow: 'ellipsis',
                        overflow: 'hidden',
                        whiteSpace: 'nowrap',
                      }}
                    />
                  );
                })}
                {remainingCount > 0 && (
                  <Chip
                    key="more-chips"
                    label={`+${remainingCount}`}
                    sx={{ backgroundColor: 'grey.300' }}
                  />
                )}
              </>
            );
          }}
          onChange={(_, value) => field.onChange(value.map((option) => option.value))}
          onBlur={field.onBlur}
          value={field.value ? options.filter((option) => field.value.includes(option.value)) : []}
          disabled={autocompleteProps?.disabled}
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...autocompleteProps}
        />
      )}
    />
  );
}

PVMultiSelect.defaultProps = {
  rules: {},
  defaultValue: [],
  textFieldProps: {},
  autocompleteProps: {},
  maxChips: 1,
};

export default PVMultiSelect;
