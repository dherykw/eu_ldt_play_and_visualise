import { useEffect } from 'react';
import {
  Control,
  Controller,
  FieldValues,
  Path,
  PathValue,
  RegisterOptions,
} from 'react-hook-form';
import useList from '../../hooks/useList';
import PVAutocomplete from '../PVAutocomplete/PVAutocomplete';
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
  defaultValue?: PathValue<TF, TN>;
  width?: number;
  textFieldProps?: Record<string, unknown>;
}

export default function PVDataSelect<
  TF extends FieldValues,
  TN extends Path<TF> = Path<TF>,
  TOption extends Option = Option,
>({
  name,
  control,
  label,
  placeholder = '',
  getOptionLabelKey = 'name' as Extract<keyof TOption, string>,
  valueKey = 'id' as Extract<keyof TOption, string>,
  rules,
  defaultValue,
  width = 500,
  textFieldProps = {},
  DOMAIN,
}: PVDataSelectProps<TF, TN, TOption>) {
  const apiService = useApiService();

  const { data, loading, error, setTrigger } = useList<TOption>(apiService, DOMAIN);

  useEffect(() => {
    setTrigger(Date.now());
  }, [setTrigger]);

  const fetchOptions = async (): Promise<TOption[]> => {
    if (error) {
      throw error;
    }
    return data || [];
  };

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <PVAutocomplete
          label={label}
          placeholder={placeholder}
          Options={fetchOptions}
          value={
            ((field.value as (string | number)[]) || [])
              .map((id) => data?.find((option) => option[valueKey] === id))
              .filter(Boolean) as TOption[]
          }
          onChange={(_, value) => {
            const mappedValue = (value as TOption[]).map((option) => option[valueKey]);
            field.onChange(mappedValue);
          }}
          getOptionLabelKey={getOptionLabelKey}
          loading={loading}
          disabled={!!error}
          width={width}
          error={!!fieldState.error || !!error}
          helperText={fieldState.error?.message || error?.message}
          textFieldProps={textFieldProps}
        />
      )}
    />
  );
}

PVDataSelect.defaultProps = {
  placeholder: '',
  getOptionLabelKey: 'name',
  valueKey: 'id',
  rules: undefined,
  defaultValue: undefined,
  width: 500,
  textFieldProps: {},
};
