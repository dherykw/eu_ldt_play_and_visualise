// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import React, { useMemo } from 'react';
import { Box, SxProps, Theme, useTheme } from '@mui/material';
import { Control, UseFormGetValues, UseFormSetValue, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVRadioGroup, { RadioOption } from '../../../components/Forms/PVRadioGroup';
import PVTextField from '../../../components/Forms/PVTextField';
import PVCheckBox from '../../../components/Forms/PVCheckBox';
import { IMAGE_TYPE, RATIO_TYPE, RESOLUTION_TYPE } from '../../../utils/mapsExportConst';

export type ImageFormat = (typeof IMAGE_TYPE)[keyof typeof IMAGE_TYPE];
export type Ratio = (typeof RATIO_TYPE)[keyof typeof RATIO_TYPE];
export type Resolution = (typeof RESOLUTION_TYPE)[keyof typeof RESOLUTION_TYPE];

export interface MapsExportFormData {
  format: ImageFormat;
  ratio: Ratio;
  resolution: Resolution;
  addLegend: boolean;
  height?: number;
  width?: number;
}

export interface MapsExportMapAsImageProps {
  readonly control: Control<MapsExportFormData>;
  readonly setValue: UseFormSetValue<MapsExportFormData>;
  readonly getValues: UseFormGetValues<MapsExportFormData>;
}

function MapsExportMapAsImage({
  control,
  setValue,
  getValues,
}: MapsExportMapAsImageProps): React.ReactElement {
  const { t } = useTranslation();
  const mapToOptions = (
    obj: Record<string, string>,
    optionStyles?: SxProps<Theme>,
  ): RadioOption[] =>
    // eslint-disable-next-line implicit-arrow-linebreak
    Object.values(obj).map((value) => ({ label: value, value, sx: optionStyles }));
  const theme = useTheme();

  const watchedRatio = useWatch({ control, name: 'ratio' });

  const screenAspectRatio = useMemo(() => {
    if (globalThis.window) {
      return window.innerWidth / window.innerHeight;
    }
    return 16 / 9;
  }, []);

  const handleHeightChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newHeight = Number.parseInt(event.target.value, 10);
    if (Number.isFinite(newHeight) && newHeight > 0) {
      const newWidth = Math.round(newHeight * screenAspectRatio);
      if (newWidth !== getValues('width')) {
        setValue('width', newWidth, { shouldValidate: true });
      }
    }
  };

  const handleWidthChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newWidth = Number.parseInt(event.target.value, 10);
    if (Number.isFinite(newWidth) && newWidth > 0) {
      const newHeight = Math.round(newWidth / screenAspectRatio);
      if (newHeight !== getValues('height')) {
        setValue('height', newHeight, { shouldValidate: true });
      }
    }
  };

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
        options={mapToOptions(IMAGE_TYPE, { ...theme.typography.bodyMedium })}
        rules={{ required: true }}
        muiProps={{
          row: false,
          label: { sx: { ...theme.typography.title5 } },
          sx: { '& .MuiRadioGroup-root': { ml: 2 } },
        }}
      />
      <PVRadioGroup
        name="ratio"
        control={control}
        label={t('domains.maps.export.ratio')}
        options={mapToOptions(RATIO_TYPE, { ...theme.typography.bodyMedium })}
        rules={{ required: true }}
        muiProps={{
          row: true,
          label: { sx: { ...theme.typography.title5 } },
          sx: { '& .MuiRadioGroup-root': { ml: 2 } },
        }}
      />
      {watchedRatio === RATIO_TYPE.FREE && (
        <Box sx={{ display: 'flex', gap: 2, mt: 1, ml: 2 }}>
          <PVTextField
            name="height"
            control={control}
            label={t('domains.maps.export.height')}
            type="number"
            rules={{ required: 'Height is required', min: { value: 1, message: 'Must be > 0' } }}
            onChange={handleHeightChange}
            placeholder={t('domains.maps.export.inputText')}
          />
          <PVTextField
            name="width"
            control={control}
            label={t('domains.maps.export.width')}
            type="number"
            rules={{ required: 'Width is required', min: { value: 1, message: 'Must be > 0' } }}
            onChange={handleWidthChange}
            placeholder={t('domains.maps.export.inputText')}
          />
        </Box>
      )}
      <PVRadioGroup
        name="resolution"
        control={control}
        label={t('domains.maps.export.resolution')}
        options={mapToOptions(RESOLUTION_TYPE, { ...theme.typography.bodyMedium })}
        rules={{ required: true }}
        muiProps={{
          row: true,
          label: { sx: { ...theme.typography.title5 } },
          sx: { '& .MuiRadioGroup-root': { ml: 2 } },
        }}
      />
      <PVCheckBox
        name="addLegend"
        control={control}
        label={t('domains.maps.export.legend')}
        formLabel={t('domains.maps.export.mapLegend')}
        defVal={false}
        muiProps={{
          formLabel: {
            sx: {
              ...theme.typography.title5,
            },
          },
          label: {
            sx: {
              ...theme.typography.bodyMedium,
            },
          },
          sx: { '& .MuiCheckbox-root': { ml: 2 } },
        }}
      />
    </Box>
  );
}

export default MapsExportMapAsImage;
