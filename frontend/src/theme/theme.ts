import { createTheme } from '@mui/material/styles';
import createComponents from './components';
import palette from './palette';
import typography from './typography';

const theme = createTheme({
  palette,
  typography,
});

theme.components = createComponents({ palette: theme.palette });

theme.app = {};

export default theme;
