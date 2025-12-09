// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import { Theme } from '@mui/material/styles';

export default function PVDialogTheme(theme: Theme) {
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
            height: '184px',
          },
        },
        sessionExpired: {
          '& .MuiDialog-paper': {
            width: '400px',
          },
        },
        cookies: {},
        confirm: {},
        export: {
          '& .MuiDialog-paper': {
            width: '548px',
          },
        },
        summary: {
          '& .MuiDialog-paper': {
            width: '750px',
            maxWidth: 'none',
            height: '650px',
            display: 'flex',
            flexDirection: 'column',
            padding: '24px',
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
