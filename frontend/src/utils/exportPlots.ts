/* eslint-disable @typescript-eslint/indent */
// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { SxProps, Theme } from '@mui/material';
import theme from '../theme/theme';

export interface FormatOption {
  label: string;
  value: string | number;
  sx?: SxProps<Theme>;
}

export const formatOptions = <T extends Record<string, string | number>>(
  formatType: T,
  // eslint-disable-next-line prettier/prettier
): FormatOption[] => Object.entries(formatType).map(([key, value]) => ({
    label: key.toUpperCase(),
    value,
    sx: { ...theme.typography.bodyMedium },
  }));

export interface PlotExportFormData {
  plotId: string;
  dataLayerId: string;
  format: PlotExportFormatType;
  width?: number;
  height?: number;
}

export type PlotExportFormatType =
  | (typeof PLOT_EXPORT_DATA_FORMAT)[keyof typeof PLOT_EXPORT_DATA_FORMAT]
  | (typeof PLOT_EXPORT_IMAGE_FORMAT)[keyof typeof PLOT_EXPORT_IMAGE_FORMAT];

export const PLOT_EXPORT_DATA_FORMAT = {
  CSV: 'csv',
  JSON: 'json',
  XML: 'xml',
} as const;

export const PLOT_EXPORT_IMAGE_FORMAT = {
  JPEG: 'jpeg',
  SVG: 'svg',
  PNG: 'png',
} as const;
