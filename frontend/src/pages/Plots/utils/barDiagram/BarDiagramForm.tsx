// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import { inputStyleSx } from '../../../../assets/styles/ComponentStyles';
import PVSelect from '../../../../components/Forms/PVSelect';
import { PlotsFormData } from '../../../../models/plots.model';
import {
  getNonDateNonEmptyProperties,
  getNumericProperties,
} from '../../../../utils/filterNumericProperties';
import PropertyFieldPair from '../PropertyFieldPair';
import { DataItem } from '../shared';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
  readonly data?: DataItem[] | null;
}

export default function BarDiagramForm({ control, t, properties, data }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  const categoryProperties = getNonDateNonEmptyProperties(properties, data);
  const valueProperties = getNumericProperties(properties, data);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }} data-testid="bar-diagram-form">
      <PropertyFieldPair
        data-testid="property-field-pair"
        control={control}
        t={t}
        categoryOptions={categoryProperties}
        valueOptions={valueProperties}
        translationPrefix={TRANSLATION_PREFIX}
        categoriesFieldName="configuration.categories"
        valuesFieldName="configuration.values"
      />
      <Box sx={{ width: 'calc(50% - 8px)' }}>
        <PVSelect
          name="configuration.barStyle"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.barStyle`) + ' *'}
          options={[
            { label: t(`${TRANSLATION_PREFIX}.fields.vertical`), value: 'VERTICAL' },
            {
              label: t(`${TRANSLATION_PREFIX}.fields.horizontal`),
              value: 'HORIZONTAL',
            },
          ]}
          rules={{ required: t('common.required_field') }}
          textFieldProps={{
            fullWidth: true,
            InputProps: { sx: inputStyleSx },
            placeholder: t(`${TRANSLATION_PREFIX}.placeholders.style`),
          }}
        />
      </Box>
    </Box>
  );
}
