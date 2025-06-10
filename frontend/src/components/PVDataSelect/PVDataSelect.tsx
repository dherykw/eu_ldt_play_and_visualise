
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
import FetchApiService from '../../services/api/FetchApiService';
import PVAutocomplete from '../PVAutocomplete/PVAutocomplete';

const apiService = new FetchApiService('http://localhost:3000/api'); // @todo: Get from context
const DOMAIN = 'dataSources';

interface PVDataSelectProps<TF extends FieldValues, TN extends Path<TF> = Path<TF>> {
  name: TN;
  control: Control<TF>;
  label: string;
  placeholder?: string;
  getOptionLabelKey?: string;
  rules?: RegisterOptions<TF, TN>;
  defaultValue?: PathValue<TF, TN>;
  width?: number;
  selectedOptions?: string[];
  textFieldProps?: any;
}

export default function PVDataSelect<TF extends FieldValues, TN extends Path<TF> = Path<TF>>({
  name,
  control,
  label,
  placeholder,
  getOptionLabelKey = 'name',
  rules,
  defaultValue,
  width = 500,
  selectedOptions = [],
  textFieldProps = {},
}: PVDataSelectProps<TF, TN>) {
  const { data, loading, error, setTrigger } = useList<{ [key: string]: any }>(apiService, DOMAIN);

  useEffect(() => {
    setTrigger(Date.now());
  }, []);

  const fetchOptions = async (): Promise<{ [key: string]: any }[]> => {
    if (error) {
      console.error('Error al cargar datos:', error);
      throw error;
    }
    if (!data || data.length === 0) {
      return [];
    }
    return data;
  };

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => {
        // Si `selectedOptions` está definido y aún no se han seteado los valores, filtrarlos desde `data`
        useEffect(() => {
          if (data && selectedOptions.length > 0 && (!field.value || field.value.length === 0)) {
            const selected = data.filter((item) =>
              selectedOptions.includes(item.id ?? item.value)
            );

            console.log('Selected options:', selected);
            field.onChange(selected);
          }
        }, [data]);

        return (
          <PVAutocomplete
            label={label}
            placeholder={placeholder}
            Options={fetchOptions}
            value={field.value || []}
            onChange={(event, value) => field.onChange(value)}
            onBlur={field.onBlur}
            getOptionLabelKey={getOptionLabelKey}
            loading={loading}
            disabled={!!error}
            width={width}
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            textFieldProps={textFieldProps}
          />
        );
      }}
    />
  );
}
