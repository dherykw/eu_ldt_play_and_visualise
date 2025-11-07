// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
export const IMAGE_TYPE = {
  PNG: 'PNG',
  JPEG: 'JPEG',
  GIF: 'GIF',
  SVG: 'SVG',
} as const;

export const RATIO_TYPE = {
  ORIGINAL: 'Original Screen',
  FOUR: '4:3',
  SIXTEEN: '16:9',
  FREE: 'Free',
} as const;

export const RESOLUTION_TYPE = {
  ONEX: '1x',
  TWOX: '2x',
} as const;

export const DATA_TYPE = {
  GEOJSON: 'GeoJSON',
} as const;

export type ImageFormat = (typeof IMAGE_TYPE)[keyof typeof IMAGE_TYPE];
export type Ratio = (typeof RATIO_TYPE)[keyof typeof RATIO_TYPE];
export type Resolution = (typeof RESOLUTION_TYPE)[keyof typeof RESOLUTION_TYPE];
export type DataFormat = (typeof DATA_TYPE)[keyof typeof DATA_TYPE];

export interface MapsExportFormData {
  format: ImageFormat | DataFormat;
  ratio?: Ratio;
  resolution?: Resolution;
  addLegend?: boolean;
  height?: number;
  width?: number;
}
