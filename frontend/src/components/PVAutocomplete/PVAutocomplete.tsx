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
}

export default function PVAutocomplete({
  label,
  placeholder = '',
  Options,
  value = [],
  onChange,
  width = 500,
  getOptionLabelKey,
}: PVAutocompleteProps) {
  const [options, setOptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const loaded = React.useRef(false);

  const handleOpen = async () => {
    setOpen(true);
    if (!loaded.current) {
      setLoading(true);
      try {
        const data = await Options();
        setOptions(data);
        loaded.current = true;
      } catch (err) {
        console.error('Error loading options:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <Autocomplete
      multiple
      open={open}
      onOpen={handleOpen}
      onClose={() => setOpen(false)}
      limitTags={2}
      options={options}
      disableCloseOnSelect
      getOptionLabel={(option) => option[getOptionLabelKey] || ''}
      loading={loading}
      renderOption={(props, option, { selected }) => (
        <li {...props}>
          <Checkbox
            icon={icon}
            checkedIcon={checkedIcon}
            style={{ marginRight: 8 }}
            checked={selected}
          />
          {option[getOptionLabelKey] || ''}
        </li>
      )}
      value={value}
      onChange={onChange}
      style={{ width }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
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
    />
  );
}
