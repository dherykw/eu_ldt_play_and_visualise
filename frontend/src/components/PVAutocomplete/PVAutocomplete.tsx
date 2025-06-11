import CheckBoxIcon from '@mui/icons-material/CheckBox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import { Box, Chip } from '@mui/material';
import Autocomplete, { AutocompleteRenderOptionState } from '@mui/material/Autocomplete';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import TextField, { TextFieldProps } from '@mui/material/TextField';
import React, { useRef, useState } from 'react';

interface Option {
  id: string | number;
  [key: string]: unknown;
}

interface PVAutocompleteProps<T extends Option> {
  label: string;
  placeholder?: string;
  Options: () => Promise<T[]>;
  value?: T[];
  onChange?: (event: React.SyntheticEvent | null, value: T[]) => void;
  width?: number;
  getOptionLabelKey?: Extract<keyof T, string>;
  loading?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  textFieldProps?: TextFieldProps;
}

export default function PVAutocomplete<T extends Option>({
  label,
  placeholder = '',
  Options,
  value = [],
  onChange,
  width = 500,
  getOptionLabelKey = 'name' as Extract<keyof T, string>,
  loading = false,
  disabled = false,
  error = false,
  helperText = '',
  textFieldProps = {},
}: Readonly<PVAutocompleteProps<T>>) {
  const [options, setOptions] = useState<T[]>([]);
  const [open, setOpen] = useState(false);
  const loaded = useRef(false);

  const handleOpen = async () => {
    setOpen(true);
    if (!loaded.current) {
      try {
        const data = await Options();
        setOptions(data);
        loaded.current = true;
      } catch (err) {
        console.error('Error loading options:', err);
      }
    }
  };

  const handleDelete = (optionToRemove: T) => {
    if (onChange) {
      const newValue = value.filter((v) => v.id !== optionToRemove.id);
      onChange(null, newValue);
    }
  };

  return (
    <Box style={{ width }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, marginBottom: 2 }}>
        {value.map((option) => (
          <Chip
            key={option.id}
            label={String(option[getOptionLabelKey] ?? '')}
            onDelete={() => handleDelete(option)}
          />
        ))}
      </Box>

      <Autocomplete
        multiple
        open={open}
        onOpen={handleOpen}
        onClose={() => setOpen(false)}
        limitTags={3}
        disableCloseOnSelect
        options={options}
        isOptionEqualToValue={(option: T, otherValue: T) => option.id === otherValue.id}
        getOptionLabel={(option: T) => String(option[getOptionLabelKey] ?? '')}
        value={value}
        onChange={onChange}
        loading={loading}
        disabled={disabled}
        renderTags={() => null}
        renderOption={(props, option: T, { selected }: AutocompleteRenderOptionState) => (
          <li {...props} key={option.id}>
            <Checkbox
              icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
              checkedIcon={<CheckBoxIcon fontSize="small" />}
              style={{ marginRight: 8 }}
              checked={selected}
            />
            {String(option[getOptionLabelKey] ?? '')}
          </li>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            placeholder={placeholder}
            error={error}
            helperText={helperText}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={20} /> : null}
                  {params.InputProps?.endAdornment}
                </>
              ),
            }}
            InputLabelProps={{
              shrink: true,
            }}
            {...textFieldProps}
          />
        )}
      />
    </Box>
  );
}

PVAutocomplete.defaultProps = {
  placeholder: '',
  value: [],
  onChange: () => {},
  width: 500,
  getOptionLabelKey: 'name',
  loading: false,
  disabled: false,
  error: false,
  helperText: '',
  textFieldProps: {},
};
