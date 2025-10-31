// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Palette } from '@mui/material/styles';

interface CustomComponentsProps {
  palette: Palette & { background: { body: string } };
}

const createComponents = ({ palette }: CustomComponentsProps) => ({
  MuiCssBaseline: {
    styleOverrides: {
      '*, *::before, *::after': {
        boxSizing: 'border-box',
      },
      html: {
        scrollBehavior: 'smooth',
      },
      body: {
        margin: 0,
        minHeight: '100vh',
        backgroundColor: palette.background.body,
      },
    },
  },
});

export default createComponents;
