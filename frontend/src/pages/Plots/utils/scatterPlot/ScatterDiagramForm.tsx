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
import { getNumericProperties } from '../../../../utils/filterNumericProperties';
import formatString from '../../../../utils/formatString';
import { DataItem } from '../shared';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
  readonly data?: DataItem[] | null;
}

export default function ScatterDiagramForm({ control, t, properties, data }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  const numericProperties = getNumericProperties(properties, data);
  const propertyOptions = numericProperties.map((prop) => ({
    label: formatString(prop),
    value: prop,
  }));

  const selectedXAxis = useWatch({ control, name: 'configuration.xAxis' });
  const selectedYAxis = useWatch({ control, name: 'configuration.yAxis' });

  const xAxisOptions = propertyOptions.filter((opt) => opt.value !== selectedYAxis);
  const yAxisOptions = propertyOptions.filter((opt) => opt.value !== selectedXAxis);

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      data-testid="scatter-diagram-form"
    >
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.xAxis"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.xAxis`) + ' *'}
            options={xAxisOptions}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.values`),
            }}
          />
        </Box>
        <Box width="50%">
          <PVSelect
            name="configuration.yAxis"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.yAxis`) + ' *'}
            options={yAxisOptions}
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
