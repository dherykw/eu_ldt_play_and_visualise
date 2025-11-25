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

export const useGPS = (enabled: boolean) => {
  const [currentGPS, setCurrentGPS] = useState<GeolocationCoordinates | null>(null);
  const [orientation, setOrientation] = useState<OrientationData | null>(null);
  const [errorGPS, setErrorGPS] = useState<number | null>(null);
  const [errorOrientation, setErrorOrientation] = useState<Error | null>(null);

  const requestOrientationPermission = useCallback(async () => {
    const doe = DeviceOrientationEvent as unknown as DeviceOrientationEventStatic;
    if (typeof doe.requestPermission === 'function') {
      try {
        const response = await doe.requestPermission();
        if (response === 'granted') {
          setErrorOrientation(null);
          return true;
        }
        setErrorOrientation(new Error('Permission denied'));
        return false;
      } catch (error) {
        setErrorOrientation(error instanceof Error ? error : new Error('Unknown error'));
        return false;
      }
    }
    return true;
  }, []);

  useEffect(() => {
    let watchId: number | undefined;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      setOrientation({
        alpha: event.alpha,
        beta: event.beta,
        gamma: event.gamma,
        absolute: event.absolute,
      });
      setErrorOrientation(null);
    };

    if (enabled) {
      if (globalThis.navigator?.geolocation) {
        watchId = globalThis.navigator.geolocation.watchPosition(
          (position) => {
            setCurrentGPS({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              altitude: position.coords.altitude,
              altitudeAccuracy: position.coords.altitudeAccuracy,
              heading: position.coords.heading,
              speed: position.coords.speed,
            } as GeolocationCoordinates);
            setErrorGPS(null);
          },
          (err) => {
            setErrorGPS(err.code);
            setCurrentGPS(null);
          },
          {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 5000,
          },
        );
      } else {
        setErrorGPS(2);
      }

      if (!globalThis.DeviceOrientationEvent) {
        setErrorOrientation(new Error('DeviceOrientationEvent not supported'));
      } else if ('ondeviceorientationabsolute' in globalThis) {
        globalThis.addEventListener(
          'deviceorientationabsolute',
          handleOrientation as EventListener,
        );
      } else {
        globalThis.addEventListener('deviceorientation', handleOrientation);
      }
    } else {
      setCurrentGPS(null);
      setOrientation(null);
      setErrorGPS(null);
      setErrorOrientation(null);
    }

    return () => {
      if (watchId !== undefined && globalThis.navigator?.geolocation) {
        globalThis.navigator.geolocation.clearWatch(watchId);
      }
      globalThis.removeEventListener('deviceorientation', handleOrientation);
      if ('ondeviceorientationabsolute' in globalThis) {
        globalThis.removeEventListener(
          'deviceorientationabsolute',
          handleOrientation as EventListener,
        );
      }
    };
  }, [enabled]);

  return { currentGPS, orientation, errorGPS, errorOrientation, requestOrientationPermission };
};

export default useGPS;
