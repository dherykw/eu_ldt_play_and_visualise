// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { SxProps, Theme } from '@mui/material';

export const inputStyleSx: SxProps<Theme> = {
  backgroundColor: 'white',

  '& .MuiInputBase-input': {
    backgroundColor: 'white',
  },

  '&:not(.MuiInputBase-multiline)': {
    height: 'auto',

    '& .MuiInputBase-input': {
      lineHeight: 1.5,
    },
  },

  '&.MuiInputBase-multiline': {
    alignItems: 'flex-start',

    '& .MuiInputBase-input': {
      padding: '3px',
      lineHeight: 1.5,
    },
  },
};

export const colorInputStyleSx: SxProps<Theme> = {
  minHeight: '56px',

  '&.MuiInputBase-sizeSmall': {
    minHeight: '40px',
  },

  '& .MuiInputBase-input': {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
    padding: 0,
    margin: 0,
    border: 0,
    pointerEvents: 'none',
  },
};

export const numberInputStyleSx: SxProps<Theme> = {
  '& input[type="number"]': {
    appearance: 'textfield',
    MozAppearance: 'textfield',

    '&::-webkit-outer-spin-button, &::-webkit-inner-spin-button': {
      WebkitAppearance: 'none',
      margin: 0,
    },
  },
};

export const accordionStyleSx: SxProps<Theme> = {
  backgroundColor: '#F2F4F5',
  marginBottom: '2px',
  borderRadius: '8px !important',
  overflow: 'hidden',
  boxShadow: 'none',

  '& .MuiFormLabel-root.MuiInputLabel-root': {
    color: '#1565c0 !important',
  },

  '& .MuiFormLabel-root.Mui-focused': {
    color: '#0d47a1 !important',
  },
};
