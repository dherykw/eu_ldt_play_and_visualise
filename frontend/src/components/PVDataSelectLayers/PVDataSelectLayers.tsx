// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import {
  Autocomplete,
  CircularProgress,
  FormControl,
  FormHelperText,
  TextField,
  Box,
} from '@mui/material';
import { useEffect, useMemo, useCallback } from 'react';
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
import { IFilter } from '../../config/interfaces';
import { useApiService } from '../../context/ApiServiceContext';
import useList from '../../hooks/useList';
import { renderTextWithEllipsis } from '../../utils/ellipsis.utils';

interface Option {
  id: string | number;
  name: string;
  [key: string]: unknown;
}

interface PVDataSelectLayersProps<
  TF extends FieldValues,
  TN extends Path<TF>,
  TOption extends Option,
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
  readonly noDataMessage?: string;
  readonly filters?: IFilter[];
  readonly disabled?: boolean;
  readonly onSelectionChange?: (selectedIds: (string | number)[]) => void;
  readonly selectedLayerIds?: (string | number)[];
  readonly options?: TOption[];
}

export default function PVDataSelectLayers<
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
  noDataMessage,
  filters,
  disabled,
  onSelectionChange,
  selectedLayerIds = [],
  options: externalOptions,
}: PVDataSelectLayersProps<TF, TN, TOption>) {
  const { t } = useTranslation();
  const apiService = useApiService();

  const { data, loading, error, setTrigger } = useList<TOption>(apiService, DOMAIN, { filters });

  useEffect(() => {
    if (!externalOptions) {
      setTrigger(Date.now());
    }
  }, [setTrigger, externalOptions]);

  const options = useMemo(() => externalOptions ?? data ?? [], [data, externalOptions]);
  const isLoading = !externalOptions && loading;

  const availableOptions = useMemo(() => {
    const filtered = options.filter((option) => {
      const id = String(option[valueKey]);
      return !selectedLayerIds.includes(id);
    });
    return filtered;
  }, [options, selectedLayerIds, valueKey]);

  const isOptionEqualToValue = useCallback(
    (option: TOption, value: TOption) => String(option[valueKey]) === String(value[valueKey]),
    [valueKey],
  );

  const getNoOptionsText = (): string => {
    const allSelected = availableOptions.length === 0 && options.length > 0;
    if (allSelected) {
      return t('common.allSelected');
    }
    if (availableOptions.length === 0) {
      return noDataMessage ?? t('common.noOptions');
    }
    return t('common.noOptions');
  };

  return (
    <Box sx={{ width }}>
      <Controller
        name={name}
        control={control}
        rules={rules}
        defaultValue={((defaultValue as (string | number)[]) || []) as PathValue<TF, TN>}
        render={({ field, fieldState }) => (
          <FormControl sx={{ width: '100%' }}>
            <Autocomplete
              multiple
              id={name}
              options={availableOptions}
              popupIcon={<ExpandMore />}
              value={[]}
              loading={isLoading}
              disabled={disabled ?? isLoading ?? (!!error && !externalOptions)}
              disableCloseOnSelect
              filterSelectedOptions
              onBlur={field.onBlur}
              getOptionLabel={(option) => String(option[getOptionLabelKey])}
              onChange={(_, newValue) => {
                const newIds = (newValue as TOption[]).map((option) => option[valueKey]);
                const currentIds = (field.value as (string | number)[]) || [];
                const combinedIds = [...currentIds, ...newIds];
                const stringIds = combinedIds.map(String);

                field.onChange(stringIds);
                onSelectionChange?.(stringIds);
              }}
              isOptionEqualToValue={isOptionEqualToValue}
              renderOption={(renderProps, option) => {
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
                    {renderTextWithEllipsis(String(option[getOptionLabelKey]))}
                  </Box>
                );
              }}
              noOptionsText={getNoOptionsText()}
              renderInput={(params) => (
                <TextField
                  id={params.id}
                  label={label}
                  placeholder={placeholder}
                  variant="outlined"
                  disabled={params.disabled}
                  fullWidth={params.fullWidth}
                  size={params.size}
                  error={!!fieldState.error || (!!error && !externalOptions)}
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
                          {isLoading ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    },
                    inputLabel: { shrink: true },
                    htmlInput: params.inputProps,
                  }}
                />
              )}
            />
            {(fieldState.error ?? (error && !externalOptions ? error : null)) && (
              <FormHelperText error>{fieldState.error?.message ?? error?.message}</FormHelperText>
            )}
          </FormControl>
        )}
      />
    </Box>
  );
}

PVDataSelectLayers.defaultProps = {
  placeholder: undefined,
  getOptionLabelKey: 'name',
  valueKey: 'id',
  rules: undefined,
  defaultValue: undefined,
  width: '100%',
  noDataMessage: undefined,
  filters: undefined,
  disabled: false,
  onSelectionChange: undefined,
  selectedLayerIds: [],
  options: undefined,
};
