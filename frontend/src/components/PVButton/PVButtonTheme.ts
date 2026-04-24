// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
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
          '&.Mui-disabled': {
            color: `${theme.palette.primary.light} !important`,
          },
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
          '&.Mui-disabled': {
            color: `${theme.palette.primary.main} !important`,
          },
        },
        tools: {
          padding: '10px 24px 10px 16px',
          backgroundColor: 'transparent',
          border: '1px solid #6F797A',
          color: theme.palette.primary.main,
          '&.Mui-disabled': {
            backgroundColor: 'transparent !important',
            border: '1px solid #6F797A !important',
            color: `${theme.palette.primary.main} !important`,
            opacity: '0.3 !important',
          },
        },
        crud: {},
        filter: {
          padding: '12px 10px',
        },
        openMap: {
          '&:hover': {
            backgroundColor: '#7383961f',
          },
        },
        map: {
          padding: '7.5px 7.5px',
          '&:hover': {
            backgroundColor: '#7383961f',
          },
        },
        mapAddLayersPlots: {
          padding: '12px',
        },
        mapCompare: {
          height: '30px',
          padding: '7.5px 12px 7.5px 9px',
          '&.Mui-disabled': {
            color: `${theme.palette.primary.main} !important`,
          },
          '&:hover': {
            backgroundColor: '#7383961f',
          },
        },
        error: {},
        add: {
          padding: '12px 0px',
        },
        export: {},
        exportPlot: {
          width: '250px',
          padding: '14px 16px',
          borderBottom: '1px solid #C4C9CF',
          borderRadius: '0px',
          color: '#21272A',
          '&:hover': {
            backgroundColor: '#f6f7f8ff',
          },
        },
      },
      modifiers: {
        disabled: {
          opacity: 0.3,
        },
        selected: {
          backgroundColor: '#0044941F !important',
          borderRadius: '6px !important',
          opacity: '1 !important',
          '&.Mui-disabled': {
            backgroundColor: '#0044941F !important',
            borderRadius: '6px !important',
            opacity: '1 !important',
          },
        },
        exportPlotSelected: {
          borderBottom: `2px solid ${theme.palette.primary.main}`,
        },
      },
    },
  };
}
