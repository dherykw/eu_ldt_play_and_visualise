import { Box, Button } from '@mui/material';
import React from 'react';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import PVSelect from '../../../../components/Forms/PVSelect';
import PVTextField from '../../../../components/Forms/PVTextField';
import PVDataSelect from '../../../../components/PVDataSelect/PVDataSelect';
import { MAX_LENGTH_FIELDS } from '../../../../config/config.const';
import { IFilter, IFilterOperator } from '../../../../config/interfaces';
import { LayerFormData } from '../../../../models/maps.model';
import { LAYER_TYPES } from '../../../../utils/mapUtils';

interface MapsFormLayerProps {
  readonly onCancel: () => void;
  readonly control: Control<LayerFormData>;
  readonly onSubmit: () => void;
  readonly validateName: (value: string) => true | string;
  readonly validateKey: (
    id: string,
    type: string,
    currentLayerIndex: number | null,
  ) => Promise<true | string>;
}

function MapsFormLayer({
  onCancel,
  control,
  onSubmit,
  validateName,
  validateKey,
}: MapsFormLayerProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box sx={{ display: 'flex', height: '100%', width: '100%', minWidth: 0, gap: 3 }}>
      <Box
        sx={{
          maxWidth: '402px',
          paddingLeft: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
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
              validate: validateName,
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
              validate: async (value, formValues) => {
                const layerType = formValues.configuration.type;
                return validateKey(value, layerType, null);
              },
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
            label={t(`${TRANSLATION_PREFIX}.fields.type`)}
            options={LAYER_TYPES.map((type) => ({
              label: t(`${TRANSLATION_PREFIX}.layers.types.${type}`),
              value: type,
            }))}
            rules={{
              required: t('common.required_field'),
              validate: async (value, formValues) => {
                const layerId = formValues.id;
                return validateKey(layerId, value, null);
              },
            }}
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
            type="color"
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
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px', gap: '2' }}>
          <Button
            variant="contained"
            color="primary"
            size="small"
            onClick={onSubmit}
            sx={{ textTransform: 'none', m: 2 }}
          >
            {t('common.ok')}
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
