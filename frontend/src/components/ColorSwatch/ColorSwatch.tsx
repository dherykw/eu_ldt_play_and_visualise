// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Box } from '@mui/material';

interface ColorSwatchProps {
  readonly color: string;
}

export const ColorSwatch = ({ color }: ColorSwatchProps) => (
  <Box
    sx={{
      width: '20px',
      height: '20px',
      backgroundColor: color,
      border: '1px solid #ccc',
      borderRadius: '4px',
    }}
  />
);
