/* eslint-disable @typescript-eslint/indent */
// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import PVButton from '../PVButton/PVButton';

interface Props {
  readonly value: boolean;
  readonly onChange: () => void;
}

export default function ExportTypeTabs({ value, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
      <PVButton
        onClick={() => onChange()}
        variants={{ type: 'primary', scope: 'exportPlot' }}
        modifiers={{ exportPlotSelected: value }}
      >
        {t('domains.maps.export.image')}
      </PVButton>
      <PVButton
        onClick={() => onChange()}
        variants={{ type: 'primary', scope: 'exportPlot' }}
        modifiers={{ exportPlotSelected: !value }}
      >
        {t('domains.maps.export.data')}
      </PVButton>
    </Box>
  );
}
