// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import FilterListIcon from '@mui/icons-material/FilterList';
import { Box, IconButton, InputAdornment, TextField } from '@mui/material';
import { SxProps, Theme } from '@mui/material/styles';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface SearchFilterFieldProps {
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly width?: SxProps<Theme>;
}

const defaultWidthValue: SxProps<Theme> = { xs: '100%', sm: '300px', md: '350px' };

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
              borderRadius: '28px',
              overflow: 'hidden',
              '& .MuiInputBase-input': {
                paddingTop: theme.spacing(2), // Ej: 16px
                paddingBottom: theme.spacing(2), // Ej: 16px
                paddingLeft: theme.spacing(2.5), // Ej: 12px
                paddingRight: theme.spacing(1.5),
              },
              gap: '4px',
              backgroundColor: '#F0F2F5',
              width: '360px',
            }),
            endAdornment: (
              <InputAdornment position="end">
                <IconButton aria-label="filter icon">
                  <FilterListIcon color="action" />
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
