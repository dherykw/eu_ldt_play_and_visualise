// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useCallback, useEffect, useRef } from 'react';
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
  const [notification, setNotification] = useState<NotificationState>({
    open: false,
    severity: 'success',
    message: '',
    autoHideDuration: AUTOHIDE_DURATION_MS,
  });

  const lastEmittedStateRef = useRef<string>('');
  const hasShownSuccessRef = useRef(false);

  const { currentGPS, orientation, errorGPS, errorOrientation, reqPermission } = useGPS(isTracking);

  const buttonVariants = { type: 'primary', scope: 'map' } as const;
  const buttonModifiers = { selected: isTracking, disabled: false };

  const handleTrackingToggle = useCallback(async () => {
    const nextTrackingState = !isTracking;

    if (nextTrackingState) {
      await reqPermission();
      hasShownSuccessRef.current = false;
    } else {
      setNotification((prev) => ({ ...prev, open: false }));
    }

    setIsTracking(nextTrackingState);
  }, [isTracking, reqPermission]);

  useEffect(() => {
    const trackingState: MapTrackingState = {
      isTracking,
      currentGPS,
      orientation,
      errorGPS,
      errorOrientation,
    };

    const serializedState = JSON.stringify(trackingState);

    const updateHandler = setTimeout(() => {
      if (serializedState !== lastEmittedStateRef.current) {
        lastEmittedStateRef.current = serializedState;
        onTrackingChange(trackingState);
      }
    }, DEBOUNCE_DELAY_MS);

    return () => clearTimeout(updateHandler);
  }, [isTracking, currentGPS, orientation, errorGPS, errorOrientation, onTrackingChange]);

  useEffect(() => {
    if (!isTracking) return;

    const gpsPerm = errorGPS?.isPermanent ? errorGPS : null;
    const orientPerm = errorOrientation?.isPermanent ? errorOrientation : null;
    const permanentError = gpsPerm ?? orientPerm;

    if (permanentError) {
      // eslint-disable-next-line prettier/prettier
      const messageKey = ERROR_MAPPING[permanentError.code] ?? 'domains.maps.tracking.error_generic';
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

    if (currentGPS && hasShownSuccessRef.current) {
      setNotification((prev) => {
        if (prev.open && prev.severity === 'warning') {
          return { ...prev, open: false };
        }
        return prev;
      });
    }
  }, [isTracking, errorGPS, errorOrientation, currentGPS, t]);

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
