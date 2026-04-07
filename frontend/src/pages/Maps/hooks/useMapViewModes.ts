// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { useState, useCallback, useEffect } from 'react';
import { NavigateFunction } from 'react-router-dom';
import { MAP_MODES } from '../../../config/config.const';
import { APP_ROUTES } from '../../../config/routes.const';

interface UseMapViewModesParams {
  mapId?: string;
  is3DEnabled: boolean;
  setIs3DEnabled: (enabled: boolean) => void;
  navigate: NavigateFunction;
}

interface UseMapViewModesReturn {
  currentMapMode: string;
  isFirstPersonViewEnabled: boolean;

  setMapMode: (mode: string) => void;
  handle3DStatusChange: (enabled: boolean) => void;
  handleFirstPersonViewStatusChange: (enabled: boolean) => void;
}

export function useMapViewModes({
  mapId,
  is3DEnabled,
  setIs3DEnabled,
  navigate,
}: UseMapViewModesParams): UseMapViewModesReturn {
  const [currentMapMode, setCurrentMapMode] = useState(MAP_MODES.TWO_D_VIEW);
  const [isFirstPersonViewEnabled, setIsFirstPersonViewEnabled] = useState(false);

  const setMapMode = useCallback(
    (mode: string) => {
      if (mode === MAP_MODES.REPORT && mapId) {
        navigate(APP_ROUTES.REPORTS.replace(':mapId', mapId));
      } else {
        setCurrentMapMode(mode);
      }
    },
    [navigate, mapId],
  );

  const handle3DStatusChange = useCallback(
    (enabled: boolean) => {
      setIs3DEnabled(enabled);
    },
    [setIs3DEnabled],
  );

  const handleFirstPersonViewStatusChange = useCallback((enabled: boolean) => {
    setIsFirstPersonViewEnabled(enabled);
  }, []);

  useEffect(() => {
    if (!is3DEnabled && currentMapMode === MAP_MODES.THREE_D_VIEW) {
      setCurrentMapMode(MAP_MODES.TWO_D_VIEW);
    }
  }, [is3DEnabled, currentMapMode]);

  return {
    currentMapMode,
    isFirstPersonViewEnabled,
    setMapMode,
    handle3DStatusChange,
    handleFirstPersonViewStatusChange,
  };
}
