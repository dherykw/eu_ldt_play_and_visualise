// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import React from 'react';
import { Box, SxProps, Theme, useTheme } from '@mui/material';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVRadioGroup, { RadioOption } from '../../../components/Forms/PVRadioGroup';
import { DATA_TYPE, MapsExportFormData } from '../../../utils/mapsExportConst';

export interface MapsExportMapAsDataProps {
  readonly control: Control<MapsExportFormData>;
}

function MapsExportMapAsData({ control }: MapsExportMapAsDataProps): React.ReactElement {
  const { t } = useTranslation();
  const mapToOptions = (
    obj: Record<string, string>,
    optionStyles?: SxProps<Theme>,
  ): RadioOption[] =>
    // eslint-disable-next-line implicit-arrow-linebreak
    Object.values(obj).map((value) => ({ label: value, value, sx: optionStyles }));
  const theme = useTheme();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
        padding: 1.5,
      }}
    >
      <PVRadioGroup
        name="format"
        control={control}
        label={t('domains.maps.export.format')}
        options={mapToOptions(DATA_TYPE, { ...theme.typography.bodyMedium })}
        rules={{ required: true }}
        muiProps={{
          row: false,
          label: { sx: { ...theme.typography.title5 } },
          sx: { '& .MuiRadioGroup-root': { ml: 2 } },
        }}
      />
    </Box>
  );
}

export default MapsExportMapAsData;
