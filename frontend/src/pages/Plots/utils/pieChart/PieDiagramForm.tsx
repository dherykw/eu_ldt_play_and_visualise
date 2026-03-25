// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { Control, useWatch } from 'react-hook-form';
import { inputStyleSx } from '../../../../assets/styles/ComponentStyles';
import PVSelect from '../../../../components/Forms/PVSelect';
import { PlotsFormData } from '../../../../models/plots.model';
import formatString from '../../../../utils/formatString';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
}

export default function PieDiagramForm({ control, t, properties }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  const propertyOptions = properties.map((prop) => ({ label: formatString(prop), value: prop }));

  const selectedCategory = useWatch({ control, name: 'configuration.categories' });

  const valuesOptions = propertyOptions.filter((opt) => opt.value !== selectedCategory);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }} data-testid="pie-chart-form">
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.categories"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.categories`) + ' *'}
            options={propertyOptions}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyleSx },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.categories`),
            }}
          />
        </Box>
        <Box width="50%">
          <PVSelect
            name="configuration.values"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.values`) + ' *'}
            options={valuesOptions}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyleSx },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.values`),
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}
