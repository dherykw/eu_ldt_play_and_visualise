// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { ExpandMore } from '@mui/icons-material';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import {
  Autocomplete,
  AutocompleteProps,
  AutocompleteRenderInputParams,
  Box,
  Chip,
  TextField,
  TextFieldProps,
} from '@mui/material';
import { SxProps, Theme } from '@mui/material/styles';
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

interface BaseProps<TF extends FieldValues, TN extends Path<TF>> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly options: PVSelectOption[];
  readonly rules?: RegisterOptions<TF, TN>;
  readonly textFieldProps?: TextFieldProps;
}
interface SingleSelectProps<TF extends FieldValues, TN extends Path<TF>> extends BaseProps<TF, TN> {
  readonly multiple?: false;
  readonly defaultValue?: PathValue<TF, TN>;
  readonly autocompleteProps?: Partial<AutocompleteProps<PVSelectOption, false, false, false>>;
}

interface MultiSelectProps<TF extends FieldValues, TN extends Path<TF>> extends BaseProps<TF, TN> {
  readonly multiple: true;
  readonly defaultValue?: PathValue<TF, TN>;
  readonly autocompleteProps?: Partial<AutocompleteProps<PVSelectOption, true, false, false>>;
  readonly maxChips?: number;
}

type Props<TF extends FieldValues, TN extends Path<TF>> =
  | SingleSelectProps<TF, TN>
  | MultiSelectProps<TF, TN>;

function getTextFieldStyles(isMultiple: boolean, additionalSx?: SxProps<Theme>): SxProps<Theme> {
  const baseStyles: SxProps<Theme> = {
    '& .MuiInputBase-root': {
      height: '56px',
      maxHeight: isMultiple ? '56px' : undefined,
      paddingRight: '14px',
      paddingLeft: '10px',
      boxSizing: 'border-box',
      backgroundColor: 'white',
      overflow: isMultiple ? 'hidden' : undefined,
    },
    '& .MuiInputBase-input': {
      paddingLeft: '40px',
      lineHeight: '44px',
      height: '44px',
      boxSizing: 'border-box',
      backgroundColor: 'white',
      overflow: isMultiple ? 'hidden' : undefined,
    },
  };

  if (isMultiple) {
    return {
      ...baseStyles,
      '& .MuiAutocomplete-inputRoot': {
        flexWrap: 'nowrap',
        maxWidth: '100%',
      },
      ...(additionalSx as Record<string, unknown>),
    };
  }

  return {
    ...baseStyles,
    ...(additionalSx as Record<string, unknown>),
  };
}

function PVSelect<TF extends FieldValues, TN extends Path<TF> = Path<TF>>(
  props: Props<TF, TN>,
): React.ReactElement {
  const {
    name,
    control,
    label,
    options,
    rules,
    defaultValue,
    textFieldProps,
    autocompleteProps,
    multiple = false,
  } = props;

  const maxChips = multiple ? ((props as MultiSelectProps<TF, TN>).maxChips ?? 1) : 1;
  const { t } = useTranslation();

  const getFieldValue = (fieldValue: unknown) => {
    if (multiple) {
      const arrayValue = fieldValue as string[] | undefined;
      return arrayValue ? options.filter((option) => arrayValue.includes(option.value)) : [];
    }
    return options.find((option) => option.value === fieldValue) ?? null;
  };

  const isOptionSelected = (option: PVSelectOption, fieldValue: unknown): boolean => {
    if (multiple) {
      const arrayValue = fieldValue as string[] | undefined;
      return arrayValue ? arrayValue.includes(option.value) : false;
    }
    return option.value === fieldValue;
  };

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <Autocomplete
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...({
            multiple,
            options,
            noOptionsText: t('common.noOptions'),
            getOptionLabel: (option: PVSelectOption) => option.label,
            popupIcon: <ExpandMore />,
            renderOption: (renderProps, option) => {
              const isSelected = isOptionSelected(option, field.value);
              const { key, ...restProps } = renderProps;
              return (
                <Box
                  key={key}
                  component="li"
                  // eslint-disable-next-line react/jsx-props-no-spreading
                  {...restProps}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  {isSelected ? (
                    <RadioButtonCheckedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                  ) : (
                    <RadioButtonUncheckedIcon sx={{ color: 'grey.400', fontSize: 20 }} />
                  )}
                  {option.label}
                </Box>
              );
            },
            renderInput: (params: AutocompleteRenderInputParams) => (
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
                sx={getTextFieldStyles(multiple, textFieldProps?.sx)}
              />
            ),
            ...(multiple && {
              renderTags: (value: PVSelectOption[], getTagProps) => (
                <>
                  {value.slice(0, maxChips).map((option, index) => {
                    const { key, ...tagProps } = getTagProps({ index });
                    return (
                      <Chip
                        key={key as React.Key}
                        label={option.label}
                        // eslint-disable-next-line react/jsx-props-no-spreading
                        {...tagProps}
                        sx={{
                          maxWidth: '150px',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                        }}
                      />
                    );
                  })}
                  {value.length - maxChips > 0 && (
                    <Chip
                      key="more-chips"
                      label={`+${value.length - maxChips}`}
                      sx={{ backgroundColor: 'grey.300' }}
                    />
                  )}
                </>
              ),
            }),
            onChange: (_, value: unknown) => {
              if (multiple) {
                field.onChange((value as PVSelectOption[]).map((option) => option.value));
              } else {
                field.onChange((value as PVSelectOption | null)?.value ?? null);
              }
            },
            onBlur: field.onBlur,
            value: getFieldValue(field.value),
            disabled: autocompleteProps?.disabled,
            ...autocompleteProps,
          } as AutocompleteProps<PVSelectOption, boolean, false, false>)}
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
  multiple: false,
};

export default PVSelect;
