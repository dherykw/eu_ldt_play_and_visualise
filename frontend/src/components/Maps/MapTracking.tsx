// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 *   Luis Aviles
 */
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import { AlertColor, Box, IconButton, Tooltip } from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGPS } from '../../hooks/useGPS';
import PVSnackbar from '../PVSnackbar/PVSnackbar';
import { MapTrackingState, TrackingError } from './maps.interfaces';

interface MapTrackingProps {
  readonly onTrackingChange: (state: MapTrackingState) => void;
  readonly disabled?: boolean;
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

function MapTracking({ onTrackingChange, disabled = false }: MapTrackingProps) {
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

  const handleTrackingToggle = useCallback(async () => {
    if (isTracking) {
      setIsTracking(false);
      setNotification((prev) => ({ ...prev, open: false }));
      return;
    }

    try {
      setIsLoading(true);
      await Promise.all([reqPermission(), new Promise((resolve) => setTimeout(resolve, 500))]);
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
      bearing: hookData.bearing,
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
      <Tooltip title={t('domains.maps.buttons.location')} arrow>
        <IconButton
          data-testid="map-tracking-button"
          onClick={handleTrackingToggle}
          disabled={isLoading || disabled}
          sx={{
            bgcolor: 'white',
            borderRadius: '4px',
            padding: '4.5px',
            '&:hover': { backgroundColor: '#e9e8e8ff' },
            '&.Mui-disabled': {
              bgcolor: 'white',
              opacity: 0.6,
            },
          }}
        >
          <GpsFixedIcon
            fontSize="small"
            sx={{
              color: 'black',
              ...(isLoading && {
                animation: 'spin 1s linear infinite',
                '@keyframes spin': {
                  '0%': { transform: 'rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg)' },
                },
              }),
            }}
          />
        </IconButton>
      </Tooltip>

      {notification.open && (
        <PVSnackbar severity={notification.severity} message={notification.message} />
      )}
    </Box>
  );
}

export default MapTracking;
