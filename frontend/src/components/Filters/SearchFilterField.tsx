import React from 'react';
import { useTranslation } from 'react-i18next';
import { TextField, InputAdornment, IconButton, Box } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { SxProps, Theme } from '@mui/material/styles';

interface SearchFilterFieldProps {
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly width?: SxProps<Theme>;
}

const defaultWidthValue: SxProps<Theme> = { xs: '100%', sm: 300, md: 350 };

function SearchFilterField(props: SearchFilterFieldProps) {
  const { t } = useTranslation();
  const { value, onChange, placeholder, width = defaultWidthValue } = props;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  return (
    <Box sx={width} data-testid="search-filter-field">
      <TextField
        data-testid="search-filter-input"
        placeholder={placeholder ?? t('common.search')}
        variant="filled"
        fullWidth
        value={value ?? ''}
        onChange={handleChange}
        slotProps={{
          input: {
            disableUnderline: true,
            sx: (theme) => ({
              borderRadius: '50px',
              overflow: 'hidden',
              '& .MuiInputBase-input': {
                paddingTop: theme.spacing(2), // Ej: 16px
                paddingBottom: theme.spacing(2), // Ej: 16px
                paddingLeft: theme.spacing(1.5), // Ej: 12px
                paddingRight: theme.spacing(1.5),
              },
            }),
            endAdornment: (
              <InputAdornment position="end">
                <IconButton edge="end" aria-label="filter icon">
                  <SearchIcon color="action" />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
    </Box>
  );
}

SearchFilterField.defaultProps = {
  placeholder: '',
  width: defaultWidthValue,
};

export default SearchFilterField;
