import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  RegisterOptions,
  PathValue,
} from 'react-hook-form';
import {
  FormControl,
  FormHelperText,
  CircularProgress,
  TextField,
  Autocomplete,
} from '@mui/material';

import useList from '../../hooks/useList';
import { useApiService } from '../../context/ApiServiceContext';

interface Option {
  id: string | number;
  [key: string]: unknown;
}

interface PVDataSelectProps<
  TF extends FieldValues,
  TN extends Path<TF> = Path<TF>,
  TOption extends Option = Option,
> {
  name: TN;
  control: Control<TF>;
  label: string;
  DOMAIN: string;
  placeholder?: string;
  getOptionLabelKey?: Extract<keyof TOption, string>;
  valueKey?: Extract<keyof TOption, string>;
  rules?: RegisterOptions<TF, TN>;
  defaultValue?: (string | number)[];
  width?: number | string;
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
}: PVDataSelectProps<TF, TN, TOption>) {
  const { t } = useTranslation();
  const apiService = useApiService();
  const { data, loading, error, setTrigger } = useList<TOption>(apiService, DOMAIN);

  useEffect(() => {
    setTrigger(Date.now());
  }, [setTrigger]);

  const options = useMemo(() => data || [], [data]);

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={(defaultValue || []) as PathValue<TF, TN>}
      render={({ field, fieldState }) => {
        const selectedOptions = useMemo(() => {
          const valueSet = new Set<string>(
            (field.value || []).map((val: Option | string | number) => {
              if (typeof val === 'object' && val !== null && valueKey in val) {
                return String(val[valueKey]);
              }
              return String(val);
            }),
          );
          const filteredOptions = options.filter((option) => {
            const id = String(option[valueKey]);
            return valueSet.has(id);
          });
          return filteredOptions;
        }, [options, field.value, valueKey]);

        const allSelected = options.length > 0 && selectedOptions.length === options.length;

        return (
          <FormControl sx={{ width }}>
            <Autocomplete
              multiple
              options={options}
              value={selectedOptions}
              loading={loading}
              disabled={loading || !!error}
              disableCloseOnSelect
              filterSelectedOptions
              getOptionLabel={(option) => String(option[getOptionLabelKey])}
              onChange={(_, newValue) => {
                const newIds = newValue.map((option) => option[valueKey]);
                field.onChange(newIds);
              }}
              isOptionEqualToValue={(option, value) => {
                const isEqual = String(option[valueKey]) === String(value[valueKey]);
                return isEqual;
              }}
              noOptionsText={allSelected ? t('common.allSelected') : t('common.noOptions')}
              renderInput={(params) => (
                <TextField
                  // eslint-disable-next-line react/jsx-props-no-spreading
                  {...params}
                  label={label}
                  placeholder={placeholder}
                  variant="outlined"
                  error={!!fieldState.error || !!error}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {loading ? <CircularProgress color="inherit" size={20} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
              // loadingText="Loading..."
            />
            {(fieldState.error || error) && (
              <FormHelperText error>{fieldState.error?.message || error?.message}</FormHelperText>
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
};
