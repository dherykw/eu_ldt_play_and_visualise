import { Theme } from '@mui/material/styles';

export default function PVButtonTheme(theme: Theme) {
  return {
    PVButton: {
      base: {
        padding: '10px 24px',
        borderRadius: '8px',
        ...theme.typography.buttonBold,
        display: 'flex',
        flexDirection: 'row' as React.CSSProperties['flexDirection'],
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        maxHeight: '40px',
      },
      variants: {
        contained: {
          backgroundColor: theme.palette.primary.main,
          color: theme.palette.primary.light,
        },
        outlined: {
          backgroundColor: 'transparent',
          border: '1px solid #6F797A',
          color: theme.palette.primary.main,
        },
        text: {
          backgroundColor: 'transparent',
          border: 'none',
          color: theme.palette.primary.main,
        },
        tools: {
          padding: '10px 24px 10px 16px',
          backgroundColor: 'transparent',
          border: '1px solid #6F797A',
          color: theme.palette.primary.main,
        },
        crud: {},
        openMap: {},
        map: { padding: '7.5px 7.5px' },
        mapCompare: {
          padding: '0px 8px',
        },
        error: {},
        add: {
          padding: '12px 0px',
        },
      },
      modifiers: {
        disabled: {
          opacity: 0.3,
        },
        selected: {
          backgroundColor: '#0044941F',
          borderRadius: '6px',
          opacity: 1,
        },
      },
    },
  };
}
