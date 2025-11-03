import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Box, Button, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import {
  DATA_TYPE,
  IMAGE_TYPE,
  MapsExportFormData,
  RATIO_TYPE,
  RESOLUTION_TYPE,
} from '../../../utils/mapsExportConst';
import { CustomError } from '../../../services/api/IApiService';
import MapsExportMapAsData from './MapsExportMapAsData';
import MapsExportMapAsImage from './MapsExportMapAsImage';

export interface MapsExportProps {
  readonly onSubmit: (data: MapsExportFormData) => void;
  readonly error?: CustomError | null;
}

function MapsExport({ onSubmit, error }: MapsExportProps): React.ReactElement {
  const { t } = useTranslation();
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const { control, handleSubmit, setValue, getValues } = useForm<MapsExportFormData>({
    defaultValues: {
      format: IMAGE_TYPE.PNG,
      ratio: RATIO_TYPE.ORIGINAL,
      resolution: RESOLUTION_TYPE.ONEX,
      addLegend: false,
    },
  });

  useEffect(() => {
    if (activeTab === 1) {
      setValue('format', DATA_TYPE.GEOJSON);
    } else {
      setValue('format', IMAGE_TYPE.PNG);
      setValue('ratio', RATIO_TYPE.ORIGINAL);
      setValue('resolution', RESOLUTION_TYPE.ONEX);
      setValue('addLegend', false);
    }
  }, [activeTab, setValue]);

  return (
    <form id="map-export-form" data-testid="map-export-form" onSubmit={handleSubmit(onSubmit)}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          borderBottom: '1px solid #C4C9CF',
        }}
      >
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Button
            onClick={() => setActiveTab(0)}
            variant="text"
            sx={{
              ...theme.typography.title4,
              color: 'text.primary',
              textTransform: 'none',
            }}
          >
            {t('domains.maps.export.image')}
          </Button>
          <Box
            sx={{
              width: '100%',
              borderBottom: activeTab === 0 ? '2px solid #004494' : 'none',
              transform: 'translateY(1px)',
            }}
          />
        </Box>
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Button
            onClick={() => setActiveTab(1)}
            variant="text"
            sx={{
              ...theme.typography.title4,
              color: 'text.primary',
              textTransform: 'none',
            }}
          >
            {t('domains.maps.export.data')}
          </Button>
          <Box
            sx={{
              width: '100%',
              borderBottom: activeTab === 1 ? '2px solid #004494' : 'none',
              transform: 'translateY(1px)',
            }}
          />
        </Box>
      </Box>
      <Box sx={{ pt: 3 }}>
        {activeTab === 0 && (
          <MapsExportMapAsImage control={control} setValue={setValue} getValues={getValues} />
        )}
        {activeTab === 1 && <MapsExportMapAsData control={control} />}
      </Box>
      {error && (
        <Box sx={{ mt: 2 }}>
          <Alert severity="error" data-testid="export-error-message">
            {error.message}
          </Alert>
        </Box>
      )}
    </form>
  );
}

export default MapsExport;

MapsExport.defaultProps = {
  error: undefined,
};
