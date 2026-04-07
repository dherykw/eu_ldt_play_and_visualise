// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { Box } from '@mui/material';
import React from 'react';
import { Control, UseFormSetValue, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { inputStyleSx } from '../../../../assets/styles/ComponentStyles';
import PVSelect from '../../../../components/Forms/PVSelect';
import PVSwitch from '../../../../components/Forms/PVSwitch';
import PVTextField from '../../../../components/Forms/PVTextField';
import { MapStyleInfo } from '../../../../components/Maps/maps.interfaces';
import PVButton from '../../../../components/PVButton/PVButton';
import PVDataSelect from '../../../../components/PVDataSelect/PVDataSelect';
import { MAX_LENGTH_FIELDS } from '../../../../config/config.const';
import { IFilter, IFilterOperator } from '../../../../config/interfaces';
import { LayerFormData } from '../../../../models/maps.model';
import { LAYER_TYPES } from '../../../../utils/mapUtils';
import LayerColorFields from './LayerColorFields';

export interface MapsFormLayerProps {
  readonly onCancel: () => void;
  readonly control: Control<LayerFormData>;
  readonly setValue: UseFormSetValue<LayerFormData>;
  readonly onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  readonly validateName: (value: string) => true | string;
  readonly validateKey: (
    id: string,
    type: string,
    currentLayerIndex: number | null,
  ) => Promise<true | string>;
  readonly mapStyleInfo: MapStyleInfo;
}

function MapsFormLayer({
  onCancel,
  control,
  setValue,
  onSubmit,
  validateName,
  validateKey,
  mapStyleInfo,
}: MapsFormLayerProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  const watchedLayerType = useWatch({
    control,
    name: 'configuration.type',
    defaultValue: '',
  });

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        minWidth: 0,
        padding: '8px',
        gap: 3,
      }}
      data-testid="maps-form-layer"
    >
      <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
        <PVTextField
          name="configuration.name"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.name`) + ' *'}
          placeholder={t(`${TRANSLATION_PREFIX}.fields.name`)}
          rules={{
            required: t('common.required_field'),
            maxLength: {
              value: MAX_LENGTH_FIELDS.MEDIUM,
              message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
            },
            validate: validateName,
          }}
          muiProps={{
            InputProps: {
              sx: inputStyleSx,
              inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
            },
          }}
        />
      </Box>
      <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
        <PVDataSelect
          name="id"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.dataLayers`) + ' *'}
          DOMAIN="dataLayers"
          width="100%"
          placeholder={t(`${TRANSLATION_PREFIX}.placeholders.dataLayers`)}
          rules={{
            required: t('common.required_field'),
            validate: async (value, fv) => validateKey(value, fv.configuration.type, null),
          }}
          multiple={false}
          noDataMessage={t('domains.maps.noAdditionalDataLayers')}
          filters={[{ field: 'type', op: IFilterOperator.NE, value: 'BASE' } as IFilter]}
        />
      </Box>
      <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
        <PVSelect
          name="configuration.type"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.type`) + ' *'}
          options={LAYER_TYPES.map((type) => ({
            label: t(`${TRANSLATION_PREFIX}.layers.types.${type}`),
            value: type,
          }))}
          rules={{
            required: t('common.required_field'),
            validate: async (value, fv) => validateKey(fv.id, value, null),
          }}
          textFieldProps={{
            fullWidth: true,
            InputProps: { sx: inputStyleSx },
            placeholder: t(`${TRANSLATION_PREFIX}.placeholders.type`),
          }}
        />
      </Box>
      {watchedLayerType === 'symbol' && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            flex: '1 1 48%',
            maxWidth: '402px',
            gap: 3,
          }}
        >
          <PVTextField
            name="configuration.propField"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.propField`)}
            rules={{
              required: t('common.required_field'),
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
            }}
            muiProps={{
              InputProps: {
                sx: inputStyleSx,
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
              },
            }}
          />
          <PVSelect
            name="configuration.mapFonts"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.mapFonts`)}
            options={mapStyleInfo.fonts.map((font) => ({ label: font, value: font }))}
            rules={{
              required: t('common.required_field'),
            }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyleSx },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.mapFonts`),
            }}
          />
        </Box>
      )}
      {watchedLayerType === 'fill-extrusion' && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            flex: '1 1 48%',
            maxWidth: '402px',
            gap: 3,
          }}
        >
          <PVTextField
            name="configuration.height"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.height`)}
            rules={{
              required: t('common.required_field'),
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
            }}
            muiProps={{
              InputProps: {
                sx: inputStyleSx,
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
              },
            }}
          />
          <PVSelect
            name="configuration.unit"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.unitMeasurement`)}
            options={[
              { label: 'm', value: 'M' },
              { label: 'dm', value: 'DM' },
              { label: 'cm', value: 'CM' },
              { label: 'mm', value: 'MM' },
            ]}
            rules={{
              required: t('common.required_field'),
            }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { sx: inputStyleSx },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.unitMeasurement`),
            }}
          />
        </Box>
      )}
      <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
        <LayerColorFields
          name="configuration.color"
          control={control}
          setValue={setValue}
          label={t(`${TRANSLATION_PREFIX}.fields.color`) + ' *'}
          defaultValue={{ default: '#000000ff', type: 'FIX' }}
          rules={{
            required: t('common.required_field'),
          }}
        />
      </Box>

      <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
        <PVTextField
          name="configuration.opacity"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.opacity`) + ' *'}
          placeholder={t(`${TRANSLATION_PREFIX}.fields.opacity`)}
          type="number"
          defVal={100}
          rules={{
            required: t('common.required_field'),
            min: { value: 0, message: t('common.invalid') },
            max: { value: 100, message: t('common.invalid') },
          }}
          muiProps={{
            InputProps: { sx: inputStyleSx },
          }}
        />
      </Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'left',
          maxWidth: '402px',
          ml: 2,
        }}
      >
        <PVSwitch
          name="configuration.interactive"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.interactive`)}
          defVal={false}
        />
      </Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'right',
          maxWidth: '402px',
          gap: '8px',
        }}
      >
        <PVButton onClick={onCancel} variants={{ type: 'secondary', scope: 'crud' }}>
          {t('common.cancel')}
        </PVButton>
        <PVButton onClick={onSubmit} variants={{ type: 'primary', scope: 'crud' }}>
          {t('common.confirm')}
        </PVButton>
      </Box>
    </Box>
  );
}

export default MapsFormLayer;
