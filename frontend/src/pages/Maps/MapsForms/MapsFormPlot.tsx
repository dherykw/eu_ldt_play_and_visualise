// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { Box, Button } from '@mui/material';
import { t } from 'i18next';
import React from 'react';
import { Control, useWatch } from 'react-hook-form';
import PVDataSelect from '../../../components/PVDataSelect/PVDataSelect';
import { IFilterOperator } from '../../../config/interfaces';
import { PlotFormData } from '../../../models/maps.model';

interface MapsFormPlotProps {
  readonly onCancel: () => void;
  readonly control: Control<PlotFormData>;
  readonly onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
}

function MapsFormPlot({ onCancel, control, onSubmit }: MapsFormPlotProps): React.ReactElement {
  const TRANSLATION_PREFIX = 'domains.maps';

  const selectedDataLayerId = useWatch({
    control,
    name: 'dataLayerId',
  });

  const selectedPlotId = useWatch({
    control,
    name: 'plotId',
  });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 2 }}>
      <Box sx={{ width: '100%', maxWidth: '402px' }}>
        <PVDataSelect
          name="dataLayerId"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.dataLayers`)}
          DOMAIN="dataLayers"
          width="100%"
          placeholder={t(`${TRANSLATION_PREFIX}.placeholders.dataLayers`)}
          multiple={false}
          noDataMessage={t('domains.maps.noAdditionalDataLayers')}
          filters={[{ field: 'type', op: IFilterOperator.NE, value: 'BASE' }]}
        />
      </Box>

      {selectedDataLayerId && (
        <Box sx={{ width: '100%', maxWidth: '402px' }}>
          <PVDataSelect
            name="plotId"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.plots`)}
            DOMAIN={`dataLayers/${selectedDataLayerId}/plots`}
            width="100%"
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.plots`)}
            multiple={false}
            noDataMessage={t('domains.maps.noPlotsAvailable')}
          />
        </Box>
      )}

      <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
        <Button
          variant="outlined"
          color="secondary"
          onClick={onCancel}
          size="small"
          sx={{ textTransform: 'none' }}
        >
          {t('common.cancel')}
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={onSubmit}
          disabled={!selectedDataLayerId || !selectedPlotId}
          size="small"
          sx={{ textTransform: 'none' }}
        >
          {t('common.add')}
        </Button>
      </Box>
    </Box>
  );
}

export default MapsFormPlot;
