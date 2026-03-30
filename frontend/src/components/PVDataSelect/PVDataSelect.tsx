// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import {
  Autocomplete,
  Box,
  CircularProgress,
  FormControl,
  FormHelperText,
  TextField,
} from '@mui/material';
import { useEffect, useMemo } from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { ExpandMore } from '@mui/icons-material';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { IFilter } from '../../config/interfaces';
import { useApiService } from '../../context/ApiServiceContext';
import useList from '../../hooks/useList';
import { renderTextWithEllipsis } from '../../utils/ellipsis.utils';

interface Option {
  id: string | number;
  [key: string]: unknown;
}

interface PVDataSelectProps<
  TF extends FieldValues,
  TN extends Path<TF> = Path<TF>,
  TOption extends Option = Option,
> {
  readonly name: TN;
  readonly control: Control<TF>;
  readonly label: string;
  readonly DOMAIN: string;
  readonly placeholder?: string;
  readonly getOptionLabelKey?: Extract<keyof TOption, string>;
  readonly valueKey?: Extract<keyof TOption, string>;
  readonly rules?: RegisterOptions<TF, TN>;
  readonly defaultValue?: (string | number)[] | string | number;
  readonly width?: number | string;
  readonly multiple?: boolean;
  readonly noDataMessage?: string;
  readonly filters?: IFilter[];
  readonly disabled?: boolean;
  readonly excludeIds?: string[];
}

export default function PVDataSelect<
  TF extends FieldValues,
  TN extends Path<TF> = Path<TF>,
  TOption extends Option = Option,
>({
  name,
  control,
  label,
  DOMAIN,
  placeholder,
  getOptionLabelKey = 'name' as Extract<keyof TOption, string>,
  valueKey = 'id' as Extract<keyof TOption, string>,
  rules,
  defaultValue,
  width,
  multiple = true,
  noDataMessage,
  filters,
  disabled,
  excludeIds = [],
}: PVDataSelectProps<TF, TN, TOption>) {
  const { t } = useTranslation();
  const apiService = useApiService();
  const { data, loading, error, setTrigger } = useList<TOption>(apiService, DOMAIN, {
    filters,
    select: true,
  });

  useEffect(() => {
    setTrigger(Date.now());
  }, [setTrigger, DOMAIN]);

  const options = useMemo(() => {
    if (!data) return [];

    if (excludeIds.length === 0) {
      return data;
    }

    const excludeSet = new Set(excludeIds.map(String));
    return data.filter((option) => !excludeSet.has(String(option[valueKey])));
  }, [data, excludeIds, valueKey]);

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={
        (multiple
          ? (defaultValue as (string | number)[]) || []
          : (defaultValue as string | number) || '') as PathValue<TF, TN>
      }
      render={({ field, fieldState }) => {
        let selectedOptions: TOption[] = [];
        if (multiple) {
          const valueSet = new Set<string>(
            (field.value || []).map((val: Option | string | number) => {
              if (typeof val === 'object' && val !== null) {
                if (valueKey in val) {
                  return String(val[valueKey]);
                }
                return String(val.id);
              }
              return String(val);
            }),
          );
          selectedOptions = options.filter((option) => {
            const id = String(option[valueKey]);
            return valueSet.has(id);
          });
        } else {
          const value = String(field.value || '');
          selectedOptions = options.filter((option) => String(option[valueKey]) === value);
        }

        const allSelected = options.length > 0 && selectedOptions.length === options.length;

        return (
          <FormControl sx={{ width }}>
            <Autocomplete
              multiple={multiple}
              options={options}
              popupIcon={<ExpandMore />}
              value={multiple ? selectedOptions : selectedOptions[0] || null}
              loading={loading}
              // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
              disabled={disabled || loading || !!error}
              disableCloseOnSelect={multiple}
              filterSelectedOptions={multiple}
              getOptionLabel={(option) => String(option[getOptionLabelKey])}
              onChange={(_, newValue) => {
                if (multiple) {
                  const newIds = (newValue as TOption[]).map((option) => option[valueKey]);
                  field.onChange(newIds);
                } else {
                  // Single selection
                  field.onChange((newValue as TOption | null)?.[valueKey] ?? '');
                }
              }}
              onBlur={field.onBlur}
              isOptionEqualToValue={(option, value) => {
                if (!value) return false;
                const isEqual = String(option[valueKey]) === String(value[valueKey]);
                return isEqual;
              }}
              renderOption={(renderProps, option) => {
                const isSelected = multiple
                  ? selectedOptions.some(
                      (selected) => String(selected[valueKey]) === String(option[valueKey]),
                    )
                  : selectedOptions[0] &&
                    String(selectedOptions[0][valueKey]) === String(option[valueKey]);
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
                    {!multiple && (
                      <>
                        {isSelected ? (
                          <RadioButtonCheckedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                        ) : (
                          <RadioButtonUncheckedIcon sx={{ color: 'grey.400', fontSize: 20 }} />
                        )}
                      </>
                    )}
                    {renderTextWithEllipsis(String(option[getOptionLabelKey]))}
                  </Box>
                );
              }}
              noOptionsText={(() => {
                if (options.length === 0) {
                  return noDataMessage ?? t('common.noOptions');
                }
                if (multiple && allSelected) {
                  return t('common.allSelected');
                }
                return t('common.noOptions');
              })()}
              renderInput={(params) => (
                <TextField
                  // eslint-disable-next-line react/jsx-props-no-spreading
                  {...params}
                  label={label}
                  placeholder={placeholder}
                  variant="outlined"
                  error={!!fieldState.error || !!error}
                  sx={{
                    backgroundColor: '#fff',
                    '& .MuiInputBase-root': {
                      backgroundColor: '#fff',
                    },
                  }}
                  slotProps={{
                    input: {
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loading ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    },
                    inputLabel: { shrink: true },
                  }}
                />
              )}
            />
            {(fieldState.error ?? error) && (
              <FormHelperText error>{fieldState.error?.message ?? error?.message}</FormHelperText>
            )}
          </FormControl>
        );
      }}
    />
  );
}

PVDataSelect.defaultProps = {
  placeholder: undefined,
  getOptionLabelKey: 'name',
  valueKey: 'id',
  rules: undefined,
  defaultValue: undefined,
  width: '100%',
  multiple: true,
  noDataMessage: undefined,
  filters: undefined,
  disabled: false,
  excludeIds: [],
};
