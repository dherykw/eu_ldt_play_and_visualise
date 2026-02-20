// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { SxProps, Theme } from '@mui/material';

export const sidebarNavSx: SxProps<Theme> = {
  minWidth: '90px',
  maxWidth: '90px',
  paddingTop: '12px',
  paddingBottom: '56px',
  display: 'flex',
  alignItems: 'center',
  flexDirection: 'column',
  gap: '12px',
};

export const sidebarItemSx = (active: boolean): SxProps<Theme> => ({
  fontFamily: "'Open Sans', sans-serif",
  fontWeight: active ? 600 : 400,
  fontSize: '12px',
  lineHeight: '16px',
  letterSpacing: '0.5px',
  textAlign: 'center',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '4px',
  padding: '0 2px 4px 2px',
  minHeight: '56px',
  width: '80px',
  maxWidth: '80px',
});

export const sidebarIconContainerSx = (active: boolean): SxProps<Theme> => ({
  height: '32px',
  width: '56px',
  borderRadius: '8px',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  backgroundColor: active ? '#fbe186' : 'transparent',
});

export const sidebarLabelMultiwordSx: SxProps<Theme> = {
  maxWidth: '80px',
  overflow: 'hidden',
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
};

export const sidebarLabelSinglewordSx: SxProps<Theme> = {
  maxWidth: '80px',
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  display: 'block',
};
