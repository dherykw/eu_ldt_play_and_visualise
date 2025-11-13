// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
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
          display: 'flex',
          alignItems: 'center',
          color: '#3F484A !important',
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
            height: '204px',
          },
        },
        cookies: {},
        confirm: {},
        export: {
          '& .MuiDialog-paper': {
            width: '500px',
          },
        },
      },
      modifiers: {},
    },
  };
}
