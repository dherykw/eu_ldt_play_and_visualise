// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { combineBoundaries, DEFAULT_BOUNDARIES } from '../../../src/utils/mapBoundaries';
import { GeographicalBoundary } from '../../../src/models/municipalities.model.js';

describe('combineBoundaries', () => {
  it('should return DEFAULT_BOUNDARIES if input is empty', () => {
    expect(combineBoundaries([])).toEqual(DEFAULT_BOUNDARIES);
    expect(combineBoundaries(undefined as unknown as GeographicalBoundary[])).toEqual(
      DEFAULT_BOUNDARIES,
    );
  });

  it('should return the same boundary if only one is provided', () => {
    const boundary: GeographicalBoundary = {
      minLatitude: 10,
      minLongitude: 20,
      maxLatitude: 30,
      maxLongitude: 40,
    };
    expect(combineBoundaries([boundary])).toEqual(boundary);
  });

  it('should combine multiple boundaries correctly', () => {
    const boundaries: GeographicalBoundary[] = [
      { minLatitude: 10, minLongitude: 20, maxLatitude: 30, maxLongitude: 40 },
      { minLatitude: 5, minLongitude: 25, maxLatitude: 35, maxLongitude: 38 },
      { minLatitude: 12, minLongitude: 18, maxLatitude: 28, maxLongitude: 45 },
    ];
    expect(combineBoundaries(boundaries)).toEqual({
      minLatitude: 5,
      minLongitude: 18,
      maxLatitude: 35,
      maxLongitude: 45,
    });
  });

  it('should handle negative and positive values', () => {
    const boundaries: GeographicalBoundary[] = [
      { minLatitude: -10, minLongitude: -20, maxLatitude: 30, maxLongitude: 40 },
      { minLatitude: 0, minLongitude: -25, maxLatitude: 35, maxLongitude: 38 },
      { minLatitude: -12, minLongitude: 18, maxLatitude: 28, maxLongitude: 45 },
    ];
    expect(combineBoundaries(boundaries)).toEqual({
      minLatitude: -12,
      minLongitude: -25,
      maxLatitude: 35,
      maxLongitude: 45,
    });
  });
});
