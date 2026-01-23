// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useMemo, useRef, useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import type { LayerConfig, MapErrorMessage, MapSource } from '../Maps/maps.interfaces';
import type { GeographicalBoundary } from '../../models/municipalities.model';
import { FirstPersonView, type FirstPersonViewHandle } from './FirstPersonView';
import { processLayersToGeoJSON, filterGeoJSONByBoundary } from './processLayersToGeoJSON';
import { XRButton } from './XRButton.tsx';

export interface FirstPersonControllerProps {
  readonly layers: LayerConfig[];
  readonly sources: MapSource[];
  readonly onError: (error: MapErrorMessage) => void;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly combineBoundary: GeographicalBoundary;
}

/*eslint-disable*/

const fetchLocalGeoData = async (): Promise<GeoJSON.FeatureCollection | null> => {
  try {
    const response = await fetch('/XR/data/geojson/geoLayer.geojson');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();

    // Handle both wrapped and direct FeatureCollection formats
    if (data.data && data.data.type === 'FeatureCollection') {
      return data.data as GeoJSON.FeatureCollection;
    }
    if (data.type === 'FeatureCollection') {
      return data as GeoJSON.FeatureCollection;
    }

    console.warn('Local GeoJSON data is not a valid FeatureCollection');
    return null;
  } catch (error) {
    console.warn('Failed to load local GeoJSON data:', error);
    return null;
  }
};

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

  // Compute GeoJSON from layers/sources
  const processedGeoData = useMemo(
    () => processLayersToGeoJSON(layers, sources, combineBoundary),
    [layers, sources, combineBoundary],
  );

  // Load local GeoJSON if no processed data available
  useEffect(() => {
    const loadGeoData = async (): Promise<void> => {
      // First try to use processed data from layers/sources
      if (processedGeoData) {
        const signature = computeGeoDataSignature(processedGeoData);
        if (signature !== geoDataSignatureRef.current) {
          geoDataSignatureRef.current = signature;
          setGeoData(processedGeoData);
        }
        return;
      }

      // Fall back to local GeoJSON file
      const localData = await fetchLocalGeoData();
      const filteredLocalData = localData
        ? filterGeoJSONByBoundary(localData, combineBoundary)
        : localData;
      const signature = computeGeoDataSignature(
        filteredLocalData as GeoJSON.FeatureCollection | null,
      );
      if (signature !== geoDataSignatureRef.current) {
        geoDataSignatureRef.current = signature;
        setGeoData(filteredLocalData as GeoJSON.FeatureCollection | null);
      }
    };

    void loadGeoData();
  }, [processedGeoData]);

  const hasData = Boolean(geoData);
  console.log(layers, sources);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlMode = new URLSearchParams(window.location.search).get('xr');
      const storageMode = window.localStorage.getItem('xrSessionMode');
      const rawMode = (urlMode ?? storageMode)?.toLowerCase();

      xrOverrideRef.current =
        rawMode === 'ar' ? 'immersive-ar' : rawMode === 'vr' ? 'immersive-vr' : null;
    }

    const checkXRSupport = async (): Promise<void> => {
      if (navigator.xr) {
        try {
          const arSupported = await navigator.xr.isSessionSupported('immersive-ar');
          const vrSupported = await navigator.xr.isSessionSupported('immersive-vr');

          const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

          let chosenMode: 'immersive-vr' | 'immersive-ar' = 'immersive-vr';
          if (arSupported && vrSupported) {
            chosenMode = isMobile ? 'immersive-ar' : 'immersive-vr';
          } else if (arSupported) {
            chosenMode = 'immersive-ar';
          } else if (vrSupported) {
            chosenMode = 'immersive-vr';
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
          console.log(`[XR Check] AR: ${arSupported}, VR: ${vrSupported}`);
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
      // Initialize XR (initXR already calls enterXRAsync internally)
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
