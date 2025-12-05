// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useCallback } from 'react';
import { OrientationData, TrackingError } from '../components/Maps/maps.interfaces';
import { calculateBearing } from '../utils/mapTracking.utils';

interface DeviceOrientationEventStatic {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 5000,
};

export const useGPS = (enabled: boolean) => {
  const [currentGPS, setCurrentGPS] = useState<GeolocationCoordinates | null>(null);
  const [orientation, setOrientation] = useState<OrientationData | null>(null);
  const [errorGPS, setErrorGPS] = useState<TrackingError | null>(null);
  const [errorOrientation, setErrorOrientation] = useState<TrackingError | null>(null);
  const [bearing, setBearing] = useState<number>(0);

  const reqPermission = useCallback(async () => {
    const doe = DeviceOrientationEvent as unknown as DeviceOrientationEventStatic;
    const hasRequestPermission = typeof doe.requestPermission === 'function';

    if (!hasRequestPermission) {
      return true;
    }

    try {
      const response = await doe.requestPermission!();
      if (response === 'granted') {
        setErrorOrientation(null);
        return true;
      }
      setErrorOrientation({ code: 'PERMISSION_DENIED', isPermanent: true });
      return false;
    } catch {
      setErrorOrientation({ code: 'UNKNOWN', isPermanent: true });
      return false;
    }
  }, []);

  const handleOrientationUpdate = useCallback((event: DeviceOrientationEvent) => {
    const { alpha, beta, gamma, absolute } = event;
    const hasData = alpha !== null || beta !== null || gamma !== null || absolute !== null;

    if (hasData) {
      setOrientation({ alpha, beta, gamma, absolute });
      setErrorOrientation(null);
    } else {
      setOrientation(null);
      setErrorOrientation({ code: 'UNAVAILABLE', isPermanent: false });
    }
  }, []);

  const handleGPSUpdate = useCallback((position: GeolocationPosition) => {
    const { coords } = position;
    const newGPS = {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy,
      altitude: coords.altitude,
      altitudeAccuracy: coords.altitudeAccuracy,
      heading: coords.heading,
      speed: coords.speed,
    } as GeolocationCoordinates;

    setCurrentGPS(newGPS);
    setErrorGPS(null);
  }, []);

  const handleGPSError = useCallback((err: GeolocationPositionError) => {
    const isPermissionDenied = err.code === err.PERMISSION_DENIED;
    const errorCode = isPermissionDenied ? 'PERMISSION_DENIED' : 'SIGNAL_LOST';

    setErrorGPS({
      code: errorCode,
      isPermanent: isPermissionDenied,
    });

    if (isPermissionDenied) {
      setCurrentGPS(null);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setCurrentGPS(null);
      setOrientation(null);
      setErrorGPS(null);
      setErrorOrientation(null);
      return undefined;
    }

    const hasGeolocation = !!globalThis.navigator?.geolocation;
    const hasDeviceOrientation = !!globalThis.DeviceOrientationEvent;
    const hasAbsoluteOrientation = 'ondeviceorientationabsolute' in globalThis;

    if (!hasGeolocation) {
      setErrorGPS({ code: 'UNSUPPORTED', isPermanent: true });
    }

    if (!hasDeviceOrientation) {
      setErrorOrientation({ code: 'UNSUPPORTED', isPermanent: true });
    }

    let watchId: number | undefined;

    if (hasGeolocation) {
      watchId = globalThis.navigator.geolocation.watchPosition(
        handleGPSUpdate,
        handleGPSError,
        GEOLOCATION_OPTIONS,
      );
    }

    if (hasDeviceOrientation) {
      globalThis.addEventListener('deviceorientation', handleOrientationUpdate);
    }

    if (hasAbsoluteOrientation) {
      globalThis.addEventListener(
        'deviceorientationabsolute',
        handleOrientationUpdate as EventListener,
      );
    }

    return () => {
      if (watchId !== undefined) {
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
  }, [enabled, handleGPSUpdate, handleGPSError, handleOrientationUpdate]);

  useEffect(() => {
    if (enabled && currentGPS && orientation) {
      const newBearing = calculateBearing(
        { currentGPS, orientation, errorGPS: null, errorOrientation: null },
        globalThis.window,
        1,
      );
      setBearing(newBearing);
    }
  }, [currentGPS, orientation, enabled]);

  return {
    currentGPS,
    orientation,
    errorGPS,
    errorOrientation,
    reqPermission,
    bearing,
  };
};

export default useGPS;
