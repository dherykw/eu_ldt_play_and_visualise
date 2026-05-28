import { Theme } from '@mui/material/styles';

export default function PVSliderTheme(theme: Theme) {
  return {
    PVSlider: {
      base: {
        '& .MuiSlider-track': {
          height: 12,
          borderRadius: 6,
          backgroundColor: theme.palette.primary.main,
          border: 'none',
        },
        '& .MuiSlider-rail': {
          height: '12px !important',

          borderRadius: 6,
          backgroundColor: theme.palette.secondary.main,
          opacity: 1,
        },
        '& .MuiSlider-thumb': {
          width: 10,
          height: 24,
          borderRadius: 1,
          backgroundColor: theme.palette.primary.main,
          boxShadow: 'none',
          borderRight: '4px solid #FFFFFF',
          borderLeft: '4px solid #FFFFFF',
          '&:hover, &.Mui-focusVisible': {
            boxShadow: 'none',
          },
          '&.Mui-active': {
            boxShadow: 'none',
          },
        },
        '& .MuiSlider-mark': {
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: theme.palette.primary.main,
          opacity: 1,
        },
        '& .MuiSlider-markActive': {
          backgroundColor: theme.palette.secondary.main,
          opacity: 1,
        },
        '&.Mui-disabled': {
          opacity: 0.4,
          pointerEvents: 'none',
        },
      },
      variants: {},
      modifiers: {},
    },
  };
}
