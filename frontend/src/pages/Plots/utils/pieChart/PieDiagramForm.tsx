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
import {
  getNonDateNonEmptyProperties,
  getNumericProperties,
} from '../../../../utils/filterNumericProperties';
import formatString from '../../../../utils/formatString';
import { DataItem } from '../shared';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
  readonly data?: DataItem[] | null;
}

export default function PieDiagramForm({ control, t, properties, data }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  const categoryProperties = getNonDateNonEmptyProperties(properties, data);
  const numericProperties = getNumericProperties(properties, data);

  const selectedCategory = useWatch({ control, name: 'configuration.categories' });
  const selectedValue = useWatch({ control, name: 'configuration.values' });

  const categoryOptions = categoryProperties
    .filter((prop) => prop !== selectedValue)
    .map((prop) => ({
      label: formatString(prop),
      value: prop,
    }));

  const valuesOptions = numericProperties
    .filter((prop) => prop !== selectedCategory)
    .map((prop) => ({ label: formatString(prop), value: prop }));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }} data-testid="pie-chart-form">
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.categories"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.categories`) + ' *'}
            options={categoryOptions}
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
