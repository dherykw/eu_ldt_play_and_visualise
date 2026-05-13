// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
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

export const autocompleteTextFieldStyles: SxProps<Theme> = {
  height: '48px',
  backgroundColor: '#fff',
  '& .MuiInputBase-root': {
    backgroundColor: '#fff',
    color: '#21272A',
    height: '48px',
  },
  '& .MuiInputBase-input': {
    color: '#21272A',
  },
  '& .MuiInputBase-input::placeholder': {
    color: '#21272A',
    opacity: 1,
  },
  '& .MuiSvgIcon-root': {
    color: '#21272A',
  },
  '& .MuiInputLabel-root': {
    color: '#3F484A',
  },
  '& .MuiInputLabel-root.Mui-focused': {
    color: '#3F484A',
  },
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: '#6F797A',
  },
  '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: '#6F797A',
  },
  '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: '#6F797A',
  },
};

export const multiSelectInputStyleSx: SxProps<Theme> = {
  ...inputStyleSx,
  '& .MuiInputBase-root': {
    minHeight: '56px',
    height: 'auto',
    maxHeight: 'none',
    alignItems: 'flex-start',
    paddingTop: '14px',
    paddingBottom: '14px',
  },
  '& .MuiAutocomplete-inputRoot': {
    flexWrap: 'wrap',
    gap: '6px',
    paddingRight: '65px !important',
  },
  '& .MuiInputBase-input': {
    minWidth: '30px',
  },
};
