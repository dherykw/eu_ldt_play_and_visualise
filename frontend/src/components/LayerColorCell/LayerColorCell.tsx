// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box, Tooltip } from '@mui/material';
import { LayerConfiguration } from '../../models/maps.model';
import { ColorSwatch } from '../ColorSwatch/ColorSwatch';
import { ColorTooltipContent } from '../ColorTooltipContent/ColorTooltipContent';

interface LayerColorCellProps {
  readonly color: string;
  readonly configuration: LayerConfiguration;
}

export const LayerColorCell = ({ color, configuration }: LayerColorCellProps) => (
  <Tooltip
    title={<ColorTooltipContent configuration={configuration} />}
    slotProps={{
      tooltip: {
        sx: {
          bgcolor: 'grey.700',
          color: 'white',
          fontSize: '0.875rem',
          maxWidth: '600px',
          padding: '12px',
        },
      },
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
      <ColorSwatch color={color} />
    </Box>
  </Tooltip>
);
