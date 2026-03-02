// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { Control, FieldValues, Path } from 'react-hook-form';
import { inputStyleSx } from '../../../assets/styles/ComponentStyles';
import PVSelect from '../../../components/Forms/PVSelect';
import formatString from '../../../utils/formatString';

interface PropertyFieldPairProps<T extends FieldValues> {
  readonly control: Control<T>;
  readonly t: (key: string) => string;
  readonly properties: string[];
  readonly translationPrefix: string;
  readonly categoriesFieldName: Path<T>;
  readonly valuesFieldName: Path<T>;
}

export default function PropertyFieldPair<T extends FieldValues>({
  control,
  t,
  properties,
  translationPrefix,
  categoriesFieldName,
  valuesFieldName,
}: PropertyFieldPairProps<T>) {
  const propertyOptions = properties.map((prop) => ({
    label: formatString(prop),
    value: prop,
  }));

  return (
    <Box sx={{ display: 'flex', gap: 2 }}>
      <Box width="calc(50% - 8px)">
        <PVSelect
          name={categoriesFieldName}
          control={control}
          label={t(`${translationPrefix}.fields.categories`) + ' *'}
          options={propertyOptions}
          rules={{ required: t('common.required_field') }}
          textFieldProps={{
            fullWidth: true,
            InputProps: { sx: inputStyleSx },
            placeholder: t(`${translationPrefix}.placeholders.categories`),
          }}
        />
      </Box>
      <Box width="calc(50% - 8px)">
        <PVSelect
          name={valuesFieldName}
          control={control}
          label={t(`${translationPrefix}.fields.values`) + ' *'}
          options={propertyOptions}
          multiple
          maxChips={1}
          rules={{ required: t('common.required_field') }}
          textFieldProps={{
            fullWidth: true,
            InputProps: { sx: inputStyleSx },
            placeholder: t(`${translationPrefix}.placeholders.values`),
          }}
        />
      </Box>
    </Box>
  );
}
