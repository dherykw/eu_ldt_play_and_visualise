import { createTheme } from '@mui/material/styles';
import PVButtonTheme from '../components/PVButton/PVButtonTheme';
import PVDataGridTheme from '../components/PVDataGrid/PVDataGridTheme';
import PVDialogTheme from '../components/PVDialog/PVDialogTheme';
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
};

export default theme;
