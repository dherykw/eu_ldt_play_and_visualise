/* eslint-disable @typescript-eslint/indent */
// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box, Typography } from '@mui/material';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import theme from '../../theme/theme';
import {
  formatOptions,
  PLOT_EXPORT_IMAGE_FORMAT,
  PlotExportFormData,
} from '../../utils/exportPlots';
import PVRadioGroup from '../Forms/PVRadioGroup';
import PVTextField from '../Forms/PVTextField';

interface ExportImageFormProps {
  readonly control: Control<PlotExportFormData>;
  readonly validateRatio: (value: number, fieldName: 'width' | 'height') => true | string;
  readonly handleWidthChange: (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => void;
  readonly handleHeightChange: (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => void;
}

export default function ExportImageForm({
  control,
  validateRatio,
  handleWidthChange,
  handleHeightChange,
}: ExportImageFormProps) {
  const { t } = useTranslation();

  return (
    <>
      <PVRadioGroup
        name="format"
        control={control}
        label={t('domains.plots.export.format')}
        options={formatOptions(PLOT_EXPORT_IMAGE_FORMAT)}
        rules={{ required: true }}
        muiProps={{
          row: false,
          label: { sx: { ...theme.typography.title5 } },
          sx: { '& .MuiRadioGroup-root': { ml: 2 } },
        }}
      />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
        <Typography sx={{ ...theme.typography.title5, color: '#00000099', mb: 1 }}>
          {t('domains.plots.export.ratio')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, ml: 2 }}>
          <PVTextField
            name="width"
            control={control}
            label={t('domains.maps.export.width')}
            type="number"
            rules={{
              required: t('domains.plots.export.widthRequired'),
              min: { value: 100, message: t('domains.plots.export.widthMin') },
              max: { value: 3000, message: t('domains.plots.export.widthMax') },
              validate: (value) => validateRatio(Number(value), 'width'),
            }}
            onChange={handleWidthChange}
          />
          <PVTextField
            name="height"
            control={control}
            label={t('domains.maps.export.height')}
            type="number"
            rules={{
              required: t('domains.plots.export.heightRequired'),
              min: { value: 100, message: t('domains.plots.export.heightMin') },
              max: { value: 3000, message: t('domains.plots.export.heightMax') },
              validate: (value) => validateRatio(Number(value), 'height'),
            }}
            onChange={handleHeightChange}
          />
        </Box>
      </Box>
    </>
  );
}
