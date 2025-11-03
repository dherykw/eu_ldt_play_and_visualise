// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { RATIO_TYPE, RESOLUTION_TYPE } from './mapsExportConst';
import { Ratio, Resolution } from '../pages/Maps/MapsExport/MapsExportMapAsImage';

export interface Dimensions {
  width: number;
  height: number;
}

export const calculateBaseDimensions = (ratio: Ratio, screenDimensions: Dimensions): Dimensions => {
  const { width: screenWidth } = screenDimensions;

  switch (ratio) {
    case RATIO_TYPE.ORIGINAL:
      return screenDimensions;

    case RATIO_TYPE.FOUR:
      return {
        width: screenWidth,
        height: Math.round(screenWidth * (3 / 4)),
      };

    case RATIO_TYPE.SIXTEEN:
      return {
        width: screenWidth,
        height: Math.round(screenWidth * (9 / 16)),
      };

    default:
      return screenDimensions;
  }
};

export const applyResolutionMultiplier = (
  dimensions: Dimensions,
  resolution: Resolution,
): Dimensions => {
  const multiplier = resolution === RESOLUTION_TYPE.TWOX ? 2 : 1;

  return {
    width: dimensions.width * multiplier,
    height: dimensions.height * multiplier,
  };
};
