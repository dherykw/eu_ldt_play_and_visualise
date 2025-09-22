import { GeographicalBoundary } from '../models/municipalities.model.js';

export const DEFAULT_BOUNDARIES: GeographicalBoundary = {
  minLatitude: 34.5,
  minLongitude: -24.5,
  maxLatitude: 81.8,
  maxLongitude: 69.05,
};

export const combineBoundaries = (boundaries: GeographicalBoundary[]): GeographicalBoundary => {
  if (!boundaries || boundaries.length === 0) {
    return DEFAULT_BOUNDARIES;
  }

  return boundaries.reduce(
    (acc, current) => ({
      minLatitude: Math.min(acc.minLatitude, current.minLatitude),
      minLongitude: Math.min(acc.minLongitude, current.minLongitude),
      maxLatitude: Math.max(acc.maxLatitude, current.maxLatitude),
      maxLongitude: Math.max(acc.maxLongitude, current.maxLongitude),
    }),
    boundaries[0],
  );
};
