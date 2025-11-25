// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import { useState, useEffect, useCallback } from 'react';

interface DeviceOrientationEventStatic {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export interface OrientationData {
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
  absolute: boolean;
}

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 5000,
};

export const useGPS = (enabled: boolean) => {
  const [currentGPS, setCurrentGPS] = useState<GeolocationCoordinates | null>(null);
  const [orientation, setOrientation] = useState<OrientationData | null>(null);
  const [errorGPS, setErrorGPS] = useState<number | null>(null);
  const [errorOrientation, setErrorOrientation] = useState<Error | null>(null);

  const reqPermission = useCallback(async () => {
    const doe = DeviceOrientationEvent as unknown as DeviceOrientationEventStatic;
    const hasRequestPermission = typeof doe.requestPermission === 'function';

    if (hasRequestPermission) {
      try {
        const response = await doe.requestPermission!();
        const isGranted = response === 'granted';

        if (isGranted) {
          setErrorOrientation(null);
          return true;
        }

        setErrorOrientation(new Error('Permission denied'));
        return false;
      } catch (error) {
        const permissionError = error instanceof Error ? error : new Error('Unknown error');
        setErrorOrientation(permissionError);
        return false;
      }
    }

    return true;
  }, []);

  const handleOrientationUpdate = useCallback((event: DeviceOrientationEvent) => {
    const { alpha, beta, gamma, absolute } = event;
    const hasData = alpha !== null || beta !== null || gamma !== null;

    if (hasData) {
      setOrientation({
        alpha,
        beta,
        gamma,
        absolute,
      });
      setErrorOrientation(null);
    }
  }, []);

  const handleGPSUpdate = useCallback((position: GeolocationPosition) => {
    const { coords } = position;
    const newGPSData = {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy,
      altitude: coords.altitude,
      altitudeAccuracy: coords.altitudeAccuracy,
      heading: coords.heading,
      speed: coords.speed,
    } as GeolocationCoordinates;

    setCurrentGPS(newGPSData);
    setErrorGPS(null);
  }, []);

  const handleGPSError = useCallback((err: GeolocationPositionError) => {
    setErrorGPS(err.code);
    setCurrentGPS(null);
  }, []);

  // eslint-disable-next-line consistent-return
  useEffect(() => {
    if (enabled) {
      let watchId: number | undefined;
      const hasGeolocation = !!globalThis.navigator?.geolocation;
      const hasDeviceOrientation = !!globalThis.DeviceOrientationEvent;
      const hasAbsoluteOrientation = 'ondeviceorientationabsolute' in globalThis;

      if (hasGeolocation) {
        watchId = globalThis.navigator.geolocation.watchPosition(
          handleGPSUpdate,
          handleGPSError,
          GEOLOCATION_OPTIONS,
        );
      } else {
        setErrorGPS(2);
      }

      if (hasDeviceOrientation) {
        globalThis.addEventListener('deviceorientation', handleOrientationUpdate);

        if (hasAbsoluteOrientation) {
          globalThis.addEventListener(
            'deviceorientationabsolute',
            handleOrientationUpdate as EventListener,
          );
        }
      } else {
        setErrorOrientation(new Error('DeviceOrientationEvent not supported'));
      }

      return () => {
        if (watchId !== undefined && hasGeolocation) {
          globalThis.navigator.geolocation.clearWatch(watchId);
        }

        globalThis.removeEventListener('deviceorientation', handleOrientationUpdate);

        if (hasAbsoluteOrientation) {
          globalThis.removeEventListener(
            'deviceorientationabsolute',
            handleOrientationUpdate as EventListener,
          );
        }
      };
    }

    setCurrentGPS(null);
    setOrientation(null);
    setErrorGPS(null);
    setErrorOrientation(null);
  }, [enabled, handleGPSUpdate, handleGPSError, handleOrientationUpdate]);

  return {
    currentGPS,
    orientation,
    errorGPS,
    errorOrientation,
    reqPermission,
  };
};

export default useGPS;
