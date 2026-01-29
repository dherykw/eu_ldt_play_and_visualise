// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Javier Serra Campos
 */
import { useMemo, useRef, useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import type { LayerConfig, MapLibreErrorMessage, MapSource } from '../Maps/maps.interfaces';
import type { GeographicalBoundary } from '../../models/municipalities.model';
import { FirstPersonView, type FirstPersonViewHandle } from './FirstPersonView';
import { processLayersToGeoJSON } from './processLayersToGeoJSON';
import { XRButton } from './XRButton.tsx';

export interface FirstPersonControllerProps {
  readonly layers: LayerConfig[];
  readonly sources: MapSource[];
  readonly onError: (error: MapLibreErrorMessage) => void;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly combineBoundary: GeographicalBoundary;
}

const computeGeoDataSignature = (data: GeoJSON.FeatureCollection | null): string => {
  if (!data) return 'null';
  try {
    return JSON.stringify(data);
  } catch {
    return String(Date.now());
  }
};

export function FirstPersonController({
  layers,
  sources,
  onError,
  onFeatureClick,
  combineBoundary,
}: FirstPersonControllerProps): React.ReactElement {
  const firstPersonRef = useRef<FirstPersonViewHandle>(null);
  const [xrSupported, setXrSupported] = useState(false);
  const [xrSessionMode, setXrSessionMode] = useState<'immersive-vr' | 'immersive-ar'>(
    'immersive-vr',
  );
  const [geoData, setGeoData] = useState<GeoJSON.FeatureCollection | null>(null);
  const xrOverrideRef = useRef<'immersive-vr' | 'immersive-ar' | null>(null);
  const geoDataSignatureRef = useRef<string>('');

  const processedGeoData = useMemo(
    () => processLayersToGeoJSON(layers, sources, combineBoundary),
    [layers, sources, combineBoundary],
  );

  useEffect(() => {
    const loadGeoData = async (): Promise<void> => {
      const signature = computeGeoDataSignature(processedGeoData);
      if (signature !== geoDataSignatureRef.current) {
        geoDataSignatureRef.current = signature;
        setGeoData(processedGeoData);
      }
    };

    void loadGeoData();
  }, [processedGeoData]);

  const hasData = Boolean(geoData);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlMode = new URLSearchParams(window.location.search).get('xr');
      const storageMode = window.localStorage.getItem('xrSessionMode');
      const rawMode = (urlMode ?? storageMode)?.toLowerCase();

      let overrideMode: 'immersive-vr' | 'immersive-ar' | null = null;
      if (rawMode === 'ar') {
        overrideMode = 'immersive-ar';
      } else if (rawMode === 'vr') {
        overrideMode = 'immersive-vr';
      }
      xrOverrideRef.current = overrideMode;
    }

    const checkXRSupport = async (): Promise<void> => {
      if (navigator.xr) {
        try {
          const arSupported = await navigator.xr.isSessionSupported('immersive-ar');
          const vrSupported = await navigator.xr.isSessionSupported('immersive-vr');

          const isHeadset = /Oculus|Quest|Vive|Pico|HoloLens|Windows Mixed Reality/i.test(
            navigator.userAgent,
          );

          let chosenMode: 'immersive-vr' | 'immersive-ar' = 'immersive-vr';
          if (arSupported && (!vrSupported || !isHeadset)) {
            chosenMode = 'immersive-ar';
          }

          const override = xrOverrideRef.current;
          if (
            override &&
            ((override === 'immersive-ar' && arSupported) ||
              (override === 'immersive-vr' && vrSupported))
          ) {
            chosenMode = override;
          }

          setXrSessionMode(chosenMode);
          setXrSupported(vrSupported || arSupported);
        } catch {
          setXrSupported(false);
        }
      }
    };
    checkXRSupport();
  }, []);

  const handleError = (error: unknown): void => {
    onError({
      message: String(error),
      type: 'map',
      domain: 'FirstPersonView',
    });
  };

  const handleXRButtonClick = async (): Promise<void> => {
    try {
      if (!firstPersonRef.current) return;
      await firstPersonRef.current.initXR?.();
      await firstPersonRef.current.toggleXRSession?.();
    } catch (error) {
      handleError(error);
    }
  };

  return (
    <Box sx={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      {xrSupported && hasData && (
        <XRButton onClick={handleXRButtonClick} sessionMode={xrSessionMode} />
      )}
      {hasData && geoData ? (
        <FirstPersonView
          ref={firstPersonRef}
          width="100%"
          height="100%"
          antialias={true}
          geoData={geoData}
          onError={handleError}
          xrSessionMode={xrSessionMode}
          onFeatureClick={onFeatureClick}
        />
      ) : (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: '#666',
            border: '1px dashed #ccc',
            borderRadius: 1,
            p: 4,
          }}
          data-testid="first-person-no-data"
        >
          <Typography variant="body1">No data to render in First Person View</Typography>
        </Box>
      )}
    </Box>
  );
}
