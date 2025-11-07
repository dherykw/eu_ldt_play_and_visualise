// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import { Alert, Box, Button, useTheme } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { CustomError } from '../../../services/api/IApiService.js';
import {
  DATA_TYPE,
  IMAGE_TYPE,
  MapsExportFormData,
  RATIO_TYPE,
  RESOLUTION_TYPE,
} from '../../../utils/mapsExportConst.js';
import MapsExportMapAsData from './MapsExportMapAsData.js';
import MapsExportMapAsImage from './MapsExportMapAsImage.js';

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
      {error && (
        <Box sx={{ mt: 2 }}>
          <Alert
            severity="error"
            icon={<CancelOutlinedIcon fontSize="inherit" />}
            data-testid="export-error-message"
            sx={{
              borderRadius: '8px',
              backgroundColor: '#FFD9DD',
            }}
          >
            {error.message}
          </Alert>
        </Box>
      )}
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
    </form>
  );
}

export default MapsExport;

MapsExport.defaultProps = {
  error: undefined,
};
