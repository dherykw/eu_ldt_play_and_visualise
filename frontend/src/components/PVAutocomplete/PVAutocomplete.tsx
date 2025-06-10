import CheckBoxIcon from '@mui/icons-material/CheckBox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import Autocomplete from '@mui/material/Autocomplete';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';
import React, { useState } from 'react';

const icon = <CheckBoxOutlineBlankIcon fontSize="small" />;
const checkedIcon = <CheckBoxIcon fontSize="small" />;

interface PVAutocompleteProps {
  label: string;
  placeholder?: string;
  Options: () => Promise<{ [key: string]: any }[]>;
  value?: any[];
  onChange?: (event: any, value: any[]) => void;
  width?: number;
  getOptionLabelKey?: string;
  loading?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  textFieldProps?: any;
}

export default function PVAutocomplete({
  label,
  placeholder = '',
  Options,
  value = [],
  onChange,
  width = 500,
  getOptionLabelKey = 'name',
  loading = false,
  disabled = false,
  error = false,
  helperText = '',
  textFieldProps = {},
}: PVAutocompleteProps) {
  const [options, setOptions] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const loaded = React.useRef(false);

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

  return (
    <Autocomplete
      multiple
      open={open}
      onOpen={handleOpen}
      onClose={() => setOpen(false)}
      limitTags={3}
      disableCloseOnSelect
      options={options}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      getOptionLabel={(option) => option[getOptionLabelKey] || ''}
      value={value}
      onChange={onChange}
      loading={loading}
      disabled={disabled}
      style={{ width }}
      renderOption={(props, option, { selected }) => {
        const { key, ...restProps } = props; // Extract key and spread the rest
        return (
          <li key={key} {...restProps}>
            <Checkbox
              icon={icon}
              checkedIcon={checkedIcon}
              style={{ marginRight: 8 }}
              checked={selected}
            />
            {option[getOptionLabelKey] || ''}
          </li>
        );
      }}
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
                {params.InputProps.endAdornment}
              </>
            ),
          }}
          {...textFieldProps}
        />
      )}
    />
  );
}
