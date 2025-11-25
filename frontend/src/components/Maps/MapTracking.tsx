// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import PVButton from '../PVButton/PVButton';
import { useGPS, OrientationData } from '../../hooks/useGPS';

interface ShowNotificationProps {
  readonly state: MapTrackingState;
}
function ShowNotification({ state }: ShowNotificationProps) {
  console.log('Showing notification for errors:', state);
  return null;
}

export interface MapTrackingState {
  isTracking: boolean;
  currentGPS: GeolocationCoordinates | null;
  orientation: OrientationData | null;
  errorGPS: number | null;
  errorOrientation: Error | null;
}

interface MapTrackingProps {
  readonly onTrackingChange: (state: MapTrackingState) => void;
}

const DEBOUNCE_DELAY_MS = 100;

function MapTracking({ onTrackingChange }: MapTrackingProps) {
  const { t } = useTranslation();
  const [isTracking, setIsTracking] = useState(false);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const lastEmittedStateRef = useRef<string>('');

  const { currentGPS, orientation, errorGPS, errorOrientation, reqPermission } = useGPS(isTracking);

  const buttonVariants = { type: 'primary', scope: 'map' } as const;
  const buttonModifiers = { selected: isTracking, disabled: false };

  const handleTrackingToggle = useCallback(async () => {
    const nextTrackingState = !isTracking;

    if (nextTrackingState) {
      await reqPermission();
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
      const hasStateChanged = serializedState !== lastEmittedStateRef.current;

      if (hasStateChanged) {
        lastEmittedStateRef.current = serializedState;
        onTrackingChange(trackingState);
      }
    }, DEBOUNCE_DELAY_MS);

    if (errorGPS ?? errorOrientation) {
      setShowErrorDialog(true);
    } else {
      setShowErrorDialog(false);
    }

    return () => {
      clearTimeout(updateHandler);
    };
  }, [isTracking, currentGPS, orientation, errorGPS, errorOrientation, onTrackingChange]);

  return (
    <>
      <PVButton
        data-testid="map-tracking-button"
        variants={buttonVariants}
        modifiers={buttonModifiers}
        onClick={handleTrackingToggle}
      >
        <GpsFixedIcon />
        {t('domains.maps.buttons.tracking')}
      </PVButton>

      {showErrorDialog ? (
        <ShowNotification
          state={{
            isTracking,
            currentGPS,
            orientation,
            errorGPS,
            errorOrientation,
          }}
        />
      ) : null}
    </>
  );
}

export default MapTracking;
