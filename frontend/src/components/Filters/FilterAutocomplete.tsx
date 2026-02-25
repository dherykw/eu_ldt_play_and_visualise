// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { ExpandMore } from '@mui/icons-material';
import { Autocomplete, Box, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { renderTextWithEllipsis } from '../../utils/ellipsis.utils';

interface FilterAutocompleteProps<T> {
  readonly value: T | null;
  readonly onChange: (value: T | null) => void;
  readonly options: readonly T[];
  readonly getOptionLabel: (option: T) => string;
  readonly label: string;
  readonly isOptionEqualToValue?: (option: T, value: T) => boolean;
  readonly testId?: string;
}

function FilterAutocomplete<T>({
  value,
  onChange,
  options,
  getOptionLabel,
  label,
  isOptionEqualToValue,
  testId,
}: FilterAutocompleteProps<T>) {
  const { t } = useTranslation();

  return (
    <Autocomplete
      fullWidth
      value={value}
      onChange={(_event, newValue) => onChange(newValue)}
      options={options}
      getOptionLabel={getOptionLabel}
      popupIcon={<ExpandMore />}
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
          sx={{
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
          }}
          slotProps={{
            inputLabel: { shrink: true },
          }}
        />
      )}
      isOptionEqualToValue={isOptionEqualToValue}
      noOptionsText={t('common.noOptions')}
    />
  );
}

export default FilterAutocomplete;
