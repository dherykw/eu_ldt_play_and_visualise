// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import React from 'react';
import { Box, Button, Typography } from '@mui/material';

interface MapsFormPlotProps {
  readonly onCancel: () => void;
}

function MapsFormPlot({ onCancel }: MapsFormPlotProps): React.ReactElement {
  return (
    <Box sx={{ display: 'flex', height: '100%', width: '100%', minWidth: 0, gap: 2 }}>
      <Typography variant="subtitle1" color="textSecondary" fontStyle="italic">
        Under Construction
      </Typography>
      <Button
        variant="outlined"
        color="secondary"
        onClick={onCancel}
        size="small"
        sx={{ textTransform: 'none' }}
      >
        Cancel
      </Button>
    </Box>
  );
}

export default MapsFormPlot;
