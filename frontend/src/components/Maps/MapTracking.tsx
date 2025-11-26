// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertColor, Box } from '@mui/material';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import PVButton from '../PVButton/PVButton';
import { useGPS, OrientationData, TrackingError } from '../../hooks/useGPS';
import PVSnackbar from '../PVSnackbar/PVSnackbar';

export interface MapTrackingState {
  isTracking: boolean;
  currentGPS: GeolocationCoordinates | null;
  orientation: OrientationData | null;
  errorGPS: TrackingError | null;
  errorOrientation: TrackingError | null;
}

interface MapTrackingProps {
  readonly onTrackingChange: (state: MapTrackingState) => void;
}

interface NotificationState {
  open: boolean;
  severity: AlertColor;
  message: string;
  autoHideDuration: number | null;
}

const DEBOUNCE_DELAY_MS = 100;
const AUTOHIDE_DURATION_MS = 3000;

const ERROR_MAPPING: Record<string, string> = {
  PERMISSION_DENIED: 'domains.maps.tracking.permission_denied',
  UNSUPPORTED: 'domains.maps.tracking.unsupported',
};

function MapTracking({ onTrackingChange }: MapTrackingProps) {
  const { t } = useTranslation();
  const [isTracking, setIsTracking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<NotificationState>({
    open: false,
    severity: 'success',
    message: '',
    autoHideDuration: AUTOHIDE_DURATION_MS,
  });

  const lastEmittedStateRef = useRef<string>('');
  const hasShownSuccessRef = useRef(false);
  const hasShownOrientationWarningRef = useRef(false);

  const hookData = useGPS(isTracking);
  const { currentGPS, orientation, errorGPS, errorOrientation, reqPermission } = hookData;

  const buttonVariants = { type: 'primary', scope: 'map' } as const;
  const buttonModifiers = { selected: isTracking, disabled: isLoading };

  const handleTrackingToggle = useCallback(async () => {
    if (isTracking) {
      setIsTracking(false);
      setNotification((prev) => ({ ...prev, open: false }));
      return;
    }

    try {
      setIsLoading(true);
      await reqPermission();
      hasShownSuccessRef.current = false;
      hasShownOrientationWarningRef.current = false;
      setIsTracking(true);
    } catch {
      setNotification({
        open: true,
        severity: 'error',
        message: t('domains.maps.tracking.error_generic'),
        autoHideDuration: AUTOHIDE_DURATION_MS,
      });
    } finally {
      setIsLoading(false);
    }
  }, [isTracking, reqPermission, t]);

  const serializedState = useMemo(() => {
    const trackingState: MapTrackingState = {
      isTracking,
      currentGPS,
      orientation,
      errorGPS,
      errorOrientation,
    };

    return JSON.stringify(trackingState, (key, value) => {
      if (key === 'currentGPS' && value) {
        const coords = value as GeolocationCoordinates;
        return {
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy,
          heading: coords.heading,
          speed: coords.speed,
          altitude: coords.altitude,
          altitudeAccuracy: coords.altitudeAccuracy,
        };
      }
      return value;
    });
  }, [isTracking, currentGPS, orientation, errorGPS, errorOrientation]);

  useEffect(() => {
    const trackingState = JSON.parse(serializedState) as MapTrackingState;
    const updateHandler = setTimeout(() => {
      if (serializedState !== lastEmittedStateRef.current) {
        lastEmittedStateRef.current = serializedState;
        onTrackingChange(trackingState);
      }
    }, DEBOUNCE_DELAY_MS);

    return () => clearTimeout(updateHandler);
  }, [serializedState, onTrackingChange]);

  const handleOrientationWarning = useCallback(
    (orientPerm: TrackingError | null, activeOrientationError: TrackingError | null) => {
      if (activeOrientationError && !hasShownOrientationWarningRef.current) {
        const messageKey = orientPerm
          ? 'domains.maps.tracking.orientation_unsupported'
          : 'domains.maps.tracking.orientation_signal_lost';

        hasShownOrientationWarningRef.current = true;
        setNotification({
          open: true,
          severity: 'warning',
          message: t(messageKey),
          autoHideDuration: AUTOHIDE_DURATION_MS,
        });
      }
    },
    [t],
  );

  const processFeedback = useCallback(() => {
    if (!isTracking) return;

    const activeOrientationError = orientation ? null : errorOrientation;
    const gpsPerm = errorGPS?.isPermanent ? errorGPS : null;
    const orientPerm = activeOrientationError?.isPermanent ? activeOrientationError : null;

    if (gpsPerm) {
      const isTotalFailure = !!orientPerm;
      const messageKey = isTotalFailure
        ? 'domains.maps.tracking.error_all_sensors'
        : (ERROR_MAPPING[gpsPerm.code] ?? 'domains.maps.tracking.error_generic');

      setNotification({
        open: true,
        severity: 'error',
        message: t(messageKey),
        autoHideDuration: AUTOHIDE_DURATION_MS,
      });
      setIsTracking(false);
      return;
    }

    if (errorGPS) {
      setNotification({
        open: true,
        severity: 'warning',
        message: t('domains.maps.tracking.signal_lost'),
        autoHideDuration: AUTOHIDE_DURATION_MS,
      });
      return;
    }

    if (currentGPS && !hasShownSuccessRef.current) {
      hasShownSuccessRef.current = true;
      setNotification({
        open: true,
        severity: 'success',
        message: t('domains.maps.tracking.success'),
        autoHideDuration: AUTOHIDE_DURATION_MS,
      });
      return;
    }

    if (currentGPS) {
      // Ensure 'Signal Lost' warning is cleared if signal is back
      setNotification((prev) => {
        if (prev.open && prev.message === t('domains.maps.tracking.signal_lost')) {
          return { ...prev, open: false };
        }
        return prev;
      });

      handleOrientationWarning(orientPerm, activeOrientationError);
    }
  }, [
    isTracking,
    errorGPS,
    errorOrientation,
    orientation,
    currentGPS,
    handleOrientationWarning,
    t,
  ]);

  useEffect(() => {
    processFeedback();
  }, [processFeedback]);

  useEffect(() => {
    if (notification.open && notification.autoHideDuration) {
      const timer = setTimeout(() => {
        setNotification((prev) => ({ ...prev, open: false }));
      }, notification.autoHideDuration);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [notification.open, notification.autoHideDuration]);

  return (
    <Box sx={{ position: 'relative', display: 'inline-block' }}>
      <PVButton
        data-testid="map-tracking-button"
        variants={buttonVariants}
        modifiers={buttonModifiers}
        onClick={handleTrackingToggle}
      >
        <GpsFixedIcon />
        {t('domains.maps.buttons.tracking')}
      </PVButton>

      {notification.open && (
        <PVSnackbar severity={notification.severity} message={notification.message} />
      )}
    </Box>
  );
}

export default MapTracking;
