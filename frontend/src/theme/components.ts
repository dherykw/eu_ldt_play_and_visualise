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
