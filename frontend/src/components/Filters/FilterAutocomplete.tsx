// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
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
          data-testid={testId}
        />
      )}
      isOptionEqualToValue={isOptionEqualToValue}
      noOptionsText={t('common.noOptions')}
    />
  );
}

export default FilterAutocomplete;
