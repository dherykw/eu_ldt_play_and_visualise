// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { RATIO_TYPE, RESOLUTION_TYPE } from '../../../src/utils/mapsExportConst';
import { Ratio, Resolution } from '../../../src/pages/Maps/MapsExport/MapsExportMapAsImage';
import {
  Dimensions,
  calculateBaseDimensions,
  applyResolutionMultiplier,
} from '../../../src/utils/mapExportUtils';

describe('calculateBaseDimensions', () => {
  const screenDimensions: Dimensions = { width: 1600, height: 900 };

  it('should return original dimensions for ORIGINAL ratio', () => {
    const result = calculateBaseDimensions(RATIO_TYPE.ORIGINAL, screenDimensions);
    expect(result).toEqual(screenDimensions);
  });

  it('should calculate 4:3 dimensions for FOUR ratio', () => {
    const result = calculateBaseDimensions(RATIO_TYPE.FOUR, screenDimensions);
    const expectedHeight = Math.round(1600 * (3 / 4));
    expect(result).toEqual({ width: 1600, height: expectedHeight });
  });

  it('should calculate 16:9 dimensions for SIXTEEN ratio', () => {
    const result = calculateBaseDimensions(RATIO_TYPE.SIXTEEN, screenDimensions);
    const expectedHeight = Math.round(1600 * (9 / 16));
    expect(result).toEqual({ width: 1600, height: expectedHeight });
  });

  it('should return original dimensions for an unknown ratio', () => {
    const unknownRatio = 'some-unhandled-ratio' as Ratio;
    const result = calculateBaseDimensions(unknownRatio, screenDimensions);
    expect(result).toEqual(screenDimensions);
  });

  it('should correctly round the calculated height', () => {
    const oddScreenDimensions: Dimensions = { width: 1025, height: 768 };
    const result = calculateBaseDimensions(RATIO_TYPE.SIXTEEN, oddScreenDimensions);
    expect(result).toEqual({ width: 1025, height: 577 });
  });
});

describe('applyResolutionMultiplier', () => {
  const baseDimensions: Dimensions = { width: 1920, height: 1080 };

  it('should double the dimensions for TWOX resolution', () => {
    const result = applyResolutionMultiplier(baseDimensions, RESOLUTION_TYPE.TWOX);
    expect(result).toEqual({ width: 3840, height: 2160 });
  });

  it('should not change dimensions for ONEX resolution', () => {
    const result = applyResolutionMultiplier(baseDimensions, RESOLUTION_TYPE.ONEX);
    expect(result).toEqual(baseDimensions);
  });

  it('should not change dimensions for an unknown resolution', () => {
    const unknownResolution = 'some-unhandled-resolution' as Resolution;
    const result = applyResolutionMultiplier(baseDimensions, unknownResolution);
    expect(result).toEqual(baseDimensions);
  });

  it('should handle zero dimensions correctly', () => {
    const zeroDimensions: Dimensions = { width: 0, height: 0 };
    const result = applyResolutionMultiplier(zeroDimensions, RESOLUTION_TYPE.TWOX);
    expect(result).toEqual({ width: 0, height: 0 });
  });
});
