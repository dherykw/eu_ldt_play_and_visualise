import React from 'react';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Control } from 'react-hook-form';
import PVDataSelect from '../../../../components/PVDataSelect/PVDataSelect';
import PVSelect from '../../../../components/Forms/PVSelect';
import PVTextField from '../../../../components/Forms/PVTextField';
import PVSwitch from '../../../../components/Forms/PVSwitch';
import { LayerFormData } from '../../../../models/maps.model';
import { MAX_LENGTH_FIELDS } from '../../../../config/config.const';
import { LAYER_TYPES } from '../../../../utils/mapUtils';

interface MapsFormLayerProps {
  onCancel: () => void;
  control: Control<LayerFormData>;
  onSubmit: () => void;
  allLayerNames: string[];
}

function MapsFormLayer({
  onCancel,
  control,
  onSubmit,
  allLayerNames,
}: MapsFormLayerProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box sx={{ display: 'flex', height: '100%', width: '100%', minWidth: 0, gap: 3 }}>
      <Box sx={{ maxWidth: '402px', paddingLeft: '16px' }}>
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
          <PVTextField
            name="configuration.name"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.name`)}
            rules={{
              required: t('common.required_field'),
              maxLength: {
                value: MAX_LENGTH_FIELDS.MEDIUM,
                message: t('common.max_length_field', { value: MAX_LENGTH_FIELDS.MEDIUM }),
              },
              validate: (value: string) => {
                const trimmedValue = value.trim().toLowerCase();
                const trimmedAllLayerNames = allLayerNames.map((name) => name.trim().toLowerCase());

                if (trimmedAllLayerNames.includes(trimmedValue)) {
                  return t('domains.maps.errors.layerNameExists');
                }
                return true;
              },
            }}
            muiProps={{
              InputProps: {
                className: 'input-style',
                inputProps: { maxLength: MAX_LENGTH_FIELDS.MEDIUM + 1 },
              },
            }}
          />
        </Box>
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
          <PVDataSelect
            name="id"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.dataLayers`)}
            DOMAIN="dataLayers"
            width="100%"
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.dataLayers`)}
            rules={{
              required: t('common.required_field'),
            }}
            multiple={false}
            noDataMessage={t('domains.maps.noAdditionalDataLayers')}
          />
        </Box>
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
          <PVSelect
            name="configuration.type"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.type`)}
            options={LAYER_TYPES.map((type) => ({
              label: t(`${TRANSLATION_PREFIX}.layers.types.${type}`),
              value: type,
            }))}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.type`),
            }}
          />
        </Box>
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
          <PVTextField
            name="configuration.color"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.color`)}
            rules={{
              required: t('common.required_field'),
            }}
            muiProps={{
              InputProps: { className: 'input-style' },
            }}
          />
        </Box>

        <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
          <PVTextField
            name="configuration.opacity"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.opacity`)}
            type="number"
            defVal={100}
            rules={{
              required: t('common.required_field'),
              min: { value: 0, message: t('common.invalid') },
              max: { value: 100, message: t('common.invalid') },
            }}
            muiProps={{
              InputProps: { className: 'input-style' },
            }}
          />
        </Box>
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
          <PVSwitch
            name="configuration.visibility"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.visibility`)}
            defVal
          />
        </Box>
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
          <Button
            variant="contained"
            color="primary"
            size="small"
            onClick={onSubmit}
            sx={{ textTransform: 'none', ml: 2 }}
          >
            OK
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            onClick={onCancel}
            size="small"
            sx={{ textTransform: 'none' }}
          >
            {t('common.cancel')}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default MapsFormLayer;
