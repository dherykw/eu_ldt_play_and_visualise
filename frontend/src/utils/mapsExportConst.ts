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
