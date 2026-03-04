// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { ExpandMore } from '@mui/icons-material';
import { Autocomplete, Box, CircularProgress, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { renderTextWithEllipsis } from '../../utils/ellipsis.utils';

const textFieldStyles = {
  height: '48px',
  backgroundColor: '#fff',
  '& .MuiInputBase-root': {
    backgroundColor: '#fff',
    color: '#21272A',
    height: '48px',
  },
  '& .MuiInputBase-input': {
    color: '#21272A',
  },
  '& .MuiInputBase-input::placeholder': {
    color: '#21272A',
    opacity: 1,
  },
  '& .MuiSvgIcon-root': {
    color: '#21272A',
  },
  '& .MuiInputLabel-root': {
    color: '#3F484A',
  },
  '& .MuiInputLabel-root.Mui-focused': {
    color: '#3F484A',
  },
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: '#6F797A',
  },
  '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: '#6F797A',
  },
  '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: '#6F797A',
  },
};

interface FilterAutocompleteProps<T> {
  readonly value: T | null;
  readonly onChange: (value: T | null) => void;
  readonly options: readonly T[];
  readonly getOptionLabel: (option: T) => string;
  readonly label: string;
  readonly isOptionEqualToValue?: (option: T, value: T) => boolean;
  readonly testId?: string;
  readonly onInputChange?: (query: string) => void;
  readonly loading?: boolean;
  readonly helperText?: string;
}

function FilterAutocomplete<T>({
  value,
  onChange,
  options,
  getOptionLabel,
  label,
  isOptionEqualToValue,
  testId,
  onInputChange,
  loading = false,
  helperText,
}: FilterAutocompleteProps<T>) {
  const { t } = useTranslation();

  const handleInputChange = (
    _event: React.SyntheticEvent,
    newInputValue: string,
    reason: string,
  ) => {
    if (onInputChange && reason === 'input') {
      onInputChange(newInputValue);
    }
  };

  return (
    <Autocomplete
      fullWidth
      value={value}
      onChange={(_event, newValue) => onChange(newValue)}
      onInputChange={handleInputChange}
      options={options}
      getOptionLabel={getOptionLabel}
      popupIcon={<ExpandMore />}
      loading={loading}
      renderOption={(renderProps, option) => {
        const { key, ...restProps } = renderProps;
        const optionLabel = getOptionLabel(option);
        return (
          <Box
            key={key}
            component="li"
            // eslint-disable-next-line react/jsx-props-no-spreading
            {...restProps}
            sx={{
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {renderTextWithEllipsis(optionLabel)}
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...params}
          label={label}
          placeholder={t('common.search')}
          variant="outlined"
          data-testid={testId}
          helperText={helperText}
          slotProps={{
            inputLabel: { shrink: true },
            input: {
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={20} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            },
          }}
          sx={textFieldStyles}
        />
      )}
      isOptionEqualToValue={isOptionEqualToValue}
      noOptionsText={t('common.noOptions')}
    />
  );
}

export default FilterAutocomplete;
