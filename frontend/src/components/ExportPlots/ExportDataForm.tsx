/* eslint-disable @typescript-eslint/indent */
// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Control } from 'react-hook-form';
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
  return (
    <PVRadioGroup
      name="format"
      control={control}
      label="Formato de datos"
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
