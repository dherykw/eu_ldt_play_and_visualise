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
import formatString from '../../../../utils/formatString';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
}

export default function ScatterDiagramForm({ control, t, properties }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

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
            options={properties.map((prop) => ({ label: formatString(prop), value: prop }))}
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
            options={properties.map((prop) => ({ label: formatString(prop), value: prop }))}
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
