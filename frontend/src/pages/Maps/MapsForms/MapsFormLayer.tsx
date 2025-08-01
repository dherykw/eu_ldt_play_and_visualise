import React from 'react';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Control } from 'react-hook-form';
import PVDataSelect from '../../../components/PVDataSelect/PVDataSelect';
import PVTextField from '../../../components/Forms/PVTextField';
import { LayerFormData } from '../../../models/maps.model';

interface MapsFormLayerProps {
  onCancel: () => void;
  control: Control<LayerFormData>;
  onSubmit: () => void;
}

function MapsFormLayer({ onCancel, control, onSubmit }: MapsFormLayerProps): React.ReactElement {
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
            }}
            muiProps={{
              InputProps: { className: 'input-style' },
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
