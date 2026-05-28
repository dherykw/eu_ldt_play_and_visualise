// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { createTheme } from '@mui/material/styles';
import PVButtonTheme from '../components/PVButton/PVButtonTheme';
import PVDataGridTheme from '../components/PVDataGrid/PVDataGridTheme';
import PVDialogTheme from '../components/PVDialog/PVDialogTheme';
import PVSliderTheme from '../components/PVSlider/PVSliderTheme';
import createComponents from './components';
import palette from './palette';
import typography from './typography';

declare module '@mui/material/styles' {}

const theme = createTheme({
  palette,
  typography,
});

theme.components = createComponents({ palette: theme.palette });

theme.app = {
  ...PVButtonTheme(theme),
  ...PVDataGridTheme(theme),
  ...PVDialogTheme(theme),
  ...PVSliderTheme(theme),
};

export default theme;
