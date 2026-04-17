// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { Box } from '@mui/material';
import { t } from 'i18next';
import React from 'react';
import { Control, useWatch } from 'react-hook-form';
import PVButton from '../../../components/PVButton/PVButton';
import PVDataSelect from '../../../components/PVDataSelect/PVDataSelect';
import { IFilterOperator } from '../../../config/interfaces';
import { PlotFormData } from '../../../models/maps.model';

interface MapsFormPlotProps {
  readonly onCancel: () => void;
  readonly control: Control<PlotFormData>;
  readonly onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  readonly selectedPlotIds?: string[];
  readonly hasChanges?: boolean;
  readonly isValid?: boolean;
}

function MapsFormPlot({
  onCancel,
  control,
  onSubmit,
  selectedPlotIds,
  hasChanges,
  isValid,
}: MapsFormPlotProps): React.ReactElement {
  const TRANSLATION_PREFIX = 'domains.maps';

  const selectedDataLayerId = useWatch({
    control,
    name: 'dataLayerId',
  });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ width: '100%', maxWidth: '402px' }}>
        <PVDataSelect
          name="dataLayerId"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.dataLayers`) + ' *'}
          DOMAIN="dataLayers"
          width="100%"
          placeholder={t(`${TRANSLATION_PREFIX}.placeholders.dataLayers`)}
          multiple={false}
          noDataMessage={t('domains.maps.noAdditionalDataLayers')}
          filters={[{ field: 'type', op: IFilterOperator.NE, value: 'BASE' }]}
          rules={{ required: true }}
        />
      </Box>

      {selectedDataLayerId && (
        <Box sx={{ width: '100%', maxWidth: '402px' }}>
          <PVDataSelect
            name="plotId"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.plots`) + ' *'}
            DOMAIN={`dataLayers/${selectedDataLayerId}/plots`}
            width="100%"
            placeholder={t(`${TRANSLATION_PREFIX}.placeholders.plots`)}
            multiple={false}
            noDataMessage={t('domains.plots.noPlotsAvailable')}
            disabled={!selectedDataLayerId}
            excludeIds={selectedPlotIds}
            rules={{ required: true }}
          />
        </Box>
      )}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          mt: 1,
          gap: 1,
          paddingRight: '8px',
        }}
      >
        <PVButton onClick={onCancel} variants={{ type: 'secondary', scope: 'crud' }}>
          {t('common.cancel')}
        </PVButton>
        <PVButton
          onClick={onSubmit}
          variants={{ type: 'primary', scope: 'crud' }}
          modifiers={{ disabled: !hasChanges || !isValid }}
        >
          {t('common.confirm')}
        </PVButton>
      </Box>
    </Box>
  );
}

export default MapsFormPlot;

MapsFormPlot.defaultProps = {
  selectedPlotIds: [],
  hasChanges: false,
  isValid: false,
};
