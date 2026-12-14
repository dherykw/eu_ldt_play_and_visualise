// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import type { Theme } from '@mui/material/styles';
import type { SystemStyleObject } from '@mui/system';

interface DialogStyles {
  base: SystemStyleObject<Theme>;
  variants: Record<string, SystemStyleObject<Theme>>;
  modifiers: Record<string, SystemStyleObject<Theme>>;
}

export default function PVDialogTheme(theme: Theme): { PVDialog: DialogStyles } {
  return {
    PVDialog: {
      base: {
        '& .MuiDialog-paper': {
          borderRadius: '16px',
          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.30), 0 2px 6px 2px rgba(0, 0, 0, 0.15)',
          backgroundColor: theme.palette.grey[100],
        },
        '& .MuiDialogTitle-root': {
          ...theme.typography.h5,
          display: 'flex',
          gap: '8px',
        },
        '& .MuiDialogContent-root': {
          padding: '0px 24px',
          ...theme.typography.bodyMedium,
          fontSize: theme.typography.bodyMedium.fontSize,
          color: '#3F484A !important',
          overflow: 'visible',
        },
        '& .MuiDialogContentText-root': {
          color: '#3F484A !important',
        },
        '& .MuiDialogActions-root': {
          padding: '24px',
        },
      },
      variants: {
        logout: {
          '& .MuiDialog-paper': {
            width: '400px',
            minHeight: '184px',
          },
        },
        sessionExpired: {
          '& .MuiDialog-paper': {
            width: '400px',
          },
        },
        cookies: {
          '& .MuiDialog-paper': {
            minWidth: '560px',
          },
        },
        confirm: {
          '& .MuiDialog-paper': {
            width: '400px',
          },
        },
        confirmExpanded: {
          '& .MuiDialog-paper': {
            width: '100%',
            maxWidth: '1000px',
          },
        },
        export: {
          '& .MuiDialog-paper': {
            width: '548px',
          },
        },
        exportMapPlot: {
          '& .MuiDialog-paper': {
            width: '548px',
            height: '458px',
            borderRadius: '16px',
          },
        },
        exportMap: {
          '& .MuiDialog-paper': {
            width: '548px',
            height: '650px',
            borderRadius: '16px',
          },
        },
        summary: {
          '& .MuiDialog-paper': {
            width: '70%',
            height: '80%',
            minWidth: '320px',
            minHeight: '400px',
            display: 'flex',
            flexDirection: 'column',
            padding: '16px',
            [theme.breakpoints.up('sm')]: {
              width: '85%',
              height: '85%',
              minHeight: '500px',
              padding: '20px',
            },
            [theme.breakpoints.up('md')]: {
              width: '75%',
              height: '80%',
              minWidth: '700px',
              minHeight: '650px',
              padding: '24px',
            },
            [theme.breakpoints.up('lg')]: {
              width: '70%',
              height: '80%',
            },
            [theme.breakpoints.up('xl')]: {
              width: '60%',
              height: '80%',
            },
            maxWidth: 'none',
          },
          '& .MuiDialogTitle-root': {
            padding: '0px',
            paddingBottom: '16px',
          },
          '& .MuiDialogContent-root': {
            padding: '0px',
            overflow: 'hidden',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          },
          '& .MuiDialogContentText-root': {
            flex: 1,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            margin: 0,
          },
        },
        compactSummary: {
          '& .MuiDialog-paper': {
            display: 'flex',
            flexDirection: 'column',
            padding: '16px',
            width: '400px !important',
            maxWidth: '400px !important',
            minHeight: '204px !important',
          },
          '& .MuiDialogTitle-root': {
            padding: '0px',
            paddingBottom: '16px',
          },
          '& .MuiDialogContent-root': {
            padding: '0px',
            overflow: 'hidden',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          },
          '& .MuiDialogContentText-root': {
            flex: 1,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            margin: 0,
          },
        },
      },
      modifiers: {},
    },
  };
}
