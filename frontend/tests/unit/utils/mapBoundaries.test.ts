// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  calculateBoundaryFromPoint,
  combineBoundaries,
  DEFAULT_BOUNDARIES,
} from '../../../src/utils/mapBoundaries';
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

describe('calculateBoundaryFromPoint', () => {
  const createMockCoords = (lat: number, lon: number): GeolocationCoordinates => {
    const coords = {
      latitude: lat,
      longitude: lon,
      accuracy: 0,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    };
    return coords as GeolocationCoordinates;
  };

  it('should return the same point as min and max if radius is 0', () => {
    const center = createMockCoords(40.4168, -3.7038);
    const result = calculateBoundaryFromPoint(center, 0);

    expect(result).toEqual({
      minLatitude: 40.4168,
      minLongitude: -3.7038,
      maxLatitude: 40.4168,
      maxLongitude: -3.7038,
    });
  });

  it('should calculate correct bounds around the Equator', () => {
    // At equator, cos(0) = 1, so latDelta and lonDelta should be equal
    const center = createMockCoords(0, 0);
    const radiusKm = 111.195; // Approx 1 degree
    const result = calculateBoundaryFromPoint(center, radiusKm);

    // 1 degree is roughly 111km. We check for approximately 1 degree delta
    expect(result.minLatitude).toBeCloseTo(-1, 1);
    expect(result.maxLatitude).toBeCloseTo(1, 1);
    expect(result.minLongitude).toBeCloseTo(-1, 1);
    expect(result.maxLongitude).toBeCloseTo(1, 1);
  });

  it('should handle negative coordinates (Southern/Western Hemispheres)', () => {
    const center = createMockCoords(-34.6037, -58.3816); // Buenos Aires
    const radiusKm = 100;
    const result = calculateBoundaryFromPoint(center, radiusKm);

    expect(result.minLatitude).toBeLessThan(-34.6037);
    expect(result.maxLatitude).toBeGreaterThan(-34.6037);
    expect(result.minLongitude).toBeLessThan(-58.3816);
    expect(result.maxLongitude).toBeGreaterThan(-58.3816);
  });

  it('should adjust longitude delta based on latitude (High Latitude)', () => {
    // At lat 60, cos(60) = 0.5. LonDelta should be roughly 2x LatDelta
    const center = createMockCoords(60, 0);
    const radiusKm = 100;
    const result = calculateBoundaryFromPoint(center, radiusKm);

    const latDelta = result.maxLatitude - center.latitude;
    const lonDelta = result.maxLongitude - center.longitude;

    expect(lonDelta).toBeGreaterThan(latDelta);
    expect(lonDelta).toBeCloseTo(latDelta * 2, 1);
  });

  it('should produce precise calculations for specific inputs', () => {
    const center = createMockCoords(40, -3);
    const radiusKm = 50;
    const result = calculateBoundaryFromPoint(center, radiusKm);

    // Constants for verification:
    // Earth Radius = 6371
    // latDelta = (50 / 6371) * (180 / PI) ≈ 0.44966
    // lonDelta = (50 / (6371 * cos(40deg))) * (180 / PI)
    // cos(40deg) ≈ 0.76604
    // lonDelta ≈ 0.44966 / 0.76604 ≈ 0.5870

    expect(result.minLatitude).toBeCloseTo(39.5503, 3);
    expect(result.maxLatitude).toBeCloseTo(40.4497, 3);
    expect(result.minLongitude).toBeCloseTo(-3.587, 3);
    expect(result.maxLongitude).toBeCloseTo(-2.413, 3);
  });
});
