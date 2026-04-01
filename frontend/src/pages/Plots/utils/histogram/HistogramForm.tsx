// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { Control } from 'react-hook-form';
import { inputStyleSx } from '../../../../assets/styles/ComponentStyles';
import PVNumberField from '../../../../components/Forms/PVNumberField';
import PVSelect from '../../../../components/Forms/PVSelect';
import { isValidNumber } from '../../../../components/Forms/validations/isValidNumber';
import { PlotsFormData } from '../../../../models/plots.model';
import { getNumericProperties } from '../../../../utils/filterNumericProperties';
import formatString from '../../../../utils/formatString';
import { DataItem } from '../shared';

interface Props {
  readonly control: Control<PlotsFormData>;
  readonly t: (key: string) => string;
  readonly properties: string[];
  readonly data: DataItem[] | null;
}

const MAX_INTERVAL = 100;

export default function HistogramForm({ control, t, properties, data }: Props) {
  const TRANSLATION_PREFIX = 'domains.plots';

  const numericProperties = getNumericProperties(properties, data);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }} data-testid="histogram-form">
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.frequencyType"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.histogramType`) + ' *'}
            options={[
              {
                label: t(`${TRANSLATION_PREFIX}.selectValues.absoluteFrequency`),
                value: 'ABSOLUTE',
              },
              {
                label: t(`${TRANSLATION_PREFIX}.selectValues.relativeFrequency`),
                value: 'RELATIVE',
              },
            ]}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyleSx },
              placeholder: 'Select frequency type',
            }}
          />
        </Box>
        <Box width="50%">
          <PVSelect
            name="configuration.histogramStyle"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.histogramStyle`) + ' *'}
            options={[
              {
                label: t(`${TRANSLATION_PREFIX}.fields.vertical`),
                value: 'VERTICAL',
              },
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
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVSelect
            name="configuration.values"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.values`) + ' *'}
            options={numericProperties.map((prop) => ({ label: formatString(prop), value: prop }))}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyleSx },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.values`),
            }}
          />
        </Box>
        <Box width="50%">
          <PVNumberField
            name="configuration.interval"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.interval`)}
            rules={{
              validate: {
                valid: (value) => isValidNumber(value, 6, true) || t('common.invalid'),
              },
              min: {
                value: 1,
                message: t('common.interval_out_of_range'),
              },
              max: {
                value: MAX_INTERVAL,
                message: t('common.interval_out_of_range'),
              },
            }}
            muiProps={{
              InputProps: { sx: inputStyleSx },
            }}
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box width="50%">
          <PVNumberField
            name="configuration.minValue"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.minValue`)}
            rules={{
              validate: {
                valid: (value) => isValidNumber(value, 6, true) || t('common.invalid'),
              },
            }}
            muiProps={{
              InputProps: { sx: inputStyleSx },
            }}
          />
        </Box>
        <Box width="50%">
          <PVNumberField
            name="configuration.maxValue"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.maxValue`)}
            rules={{
              validate: {
                valid: (value) => isValidNumber(value, 6, true) || t('common.invalid'),
              },
            }}
            muiProps={{
              InputProps: { sx: inputStyleSx },
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}
