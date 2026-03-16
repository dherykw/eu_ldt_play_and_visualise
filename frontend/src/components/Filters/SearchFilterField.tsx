// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import ClearIcon from '@mui/icons-material/Clear';
import FilterListIcon from '@mui/icons-material/FilterList';
import { Box, IconButton, InputAdornment, TextField } from '@mui/material';
import { SxProps, Theme } from '@mui/material/styles';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface SearchFilterFieldProps {
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly width?: SxProps<Theme>;
  readonly onFilterIconClick?: () => void;
}

const defaultWidthValue: SxProps<Theme> = { xs: '100%', sm: '300px', md: '350px' };

function SearchFilterField(props: SearchFilterFieldProps) {
  const { t } = useTranslation();
  const { value, onChange, placeholder, width = defaultWidthValue, onFilterIconClick } = props;

  const [localValue, setLocalValue] = useState(value ?? '');
  const isFirstRender = useRef(true);

  useEffect(() => {
    setLocalValue(value ?? '');
  }, [value]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      onChange(localValue);
    }, 500);

    return () => clearTimeout(timer);
  }, [localValue]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalValue(e.target.value);
  };

  const handleClear = () => {
    setLocalValue('');
    onChange('');
  };

  return (
    <Box sx={width} data-testid="search-filter-field">
      <TextField
        data-testid="search-filter-input"
        placeholder={placeholder ?? t('common.search')}
        variant="filled"
        fullWidth
        value={localValue}
        onChange={handleChange}
        slotProps={{
          input: {
            disableUnderline: true,
            sx: (theme) => ({
              height: '48px',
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
                {localValue && (
                  <IconButton
                    aria-label="clear search"
                    onClick={handleClear}
                    size="small"
                    sx={{ padding: '4px' }}
                  >
                    <ClearIcon fontSize="small" />
                  </IconButton>
                )}
                <IconButton
                  aria-label="filter icon"
                  onClick={onFilterIconClick}
                  disabled={!onFilterIconClick}
                >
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

export default SearchFilterField;
