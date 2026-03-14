// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import theme from '../../theme/theme';
import {
  formatOptions,
  PLOT_EXPORT_DATA_FORMAT,
  PlotExportFormData,
} from '../../utils/exportPlots';
import PVRadioGroup from '../Forms/PVRadioGroup';

interface ExportDataFormProps {
  readonly control: Control<PlotExportFormData>;
}

export default function ExportDataForm({ control }: ExportDataFormProps) {
  const { t } = useTranslation();
  return (
    <PVRadioGroup
      name="format"
      control={control}
      label={t('domains.plots.export.dataFormat')}
      options={formatOptions(PLOT_EXPORT_DATA_FORMAT)}
      rules={{ required: true }}
      muiProps={{
        row: false,
        label: { sx: { ...theme.typography.title5 } },
        sx: { '& .MuiRadioGroup-root': { ml: 2 } },
      }}
    />
  );
}
