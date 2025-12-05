// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { OrientationData } from '../components/Maps/maps.interfaces';

type GPSData = {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
};

export type SensorData = {
  currentGPS: GPSData;
  orientation: OrientationData | null;
  errorGPS: string | null;
  errorOrientation: string | null;
};

function getScreenRotationAngle(win: Window): number {
  return win?.screen?.orientation?.angle ?? 0;
}

function normalizeHeading(degrees: number): number {
  let normalized = degrees % 360;
  if (normalized < 0) normalized += 360;
  return normalized;
}

function getCompassBearing(
  orientation: OrientationData | null,
  screenAngle: number,
): number | null {
  if (!orientation || !orientation.absolute || orientation.alpha === null) return null;

  const { alpha } = orientation;
  const compassBearing = normalizeHeading(alpha - screenAngle);
  return compassBearing;
}

function getGPSBearing(gpsData: GPSData, minSpeedThreshold: number): number | null {
  if (gpsData.heading === null || gpsData.heading === undefined) return null;
  if (gpsData.speed === null || gpsData.speed < minSpeedThreshold) return null;

  return normalizeHeading(gpsData.heading);
}

export function calculateBearing(
  data: SensorData,
  win: Window,
  minSpeedThreshold: number = 1,
): number {
  const screenRotationAngle = getScreenRotationAngle(win);
  const gpsBearing = getGPSBearing(data.currentGPS, minSpeedThreshold);
  if (gpsBearing !== null) return gpsBearing;

  if (data.orientation) {
    const compassBearing = getCompassBearing(data.orientation, screenRotationAngle);
    if (compassBearing !== null) return compassBearing;
  }

  return 0;
}
