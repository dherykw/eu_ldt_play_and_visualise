import React, { CSSProperties, useEffect, useMemo, useState } from 'react';
import { Alert, Typography, Box } from '@mui/material';
import { LayerProps, MapRef } from 'react-map-gl/maplibre';
import { LayerConfig, MapError, MapInitialViewState, MapSource } from './maps.interfaces';
import type { MapViewProps } from './MapView';
import { IApiService } from '../../services/api/IApiService';
import useSourcesData from '../../hooks/useSourcesData';
import useNewMapSources from '../../hooks/useNewMapSources';
import { mapLayerConfigToLayerProps } from '../../utils/mapUtils';

interface MapControllerProps {
  readonly apiService: IApiService;
  readonly initialViewState: MapInitialViewState;
  readonly mapStyle: string;
  readonly style: CSSProperties;
  readonly layers: LayerConfig[];
  readonly maxPitch?: number;
  readonly id: string | undefined;
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly onErrors: (errors: MapError[]) => void;
}

function MapController({
  apiService,
  initialViewState,
  mapStyle,
  style,
  layers,
  maxPitch,
  id,
  MapViewComponent,
  mapRef,
  shouldCapture,
  onMapCaptured,
  onErrors,
}: MapControllerProps): React.ReactElement {
  const { mapSources, isLoadingMapData, mapErrors } = useSourcesData(apiService, id ?? '');
  const [allMapSources, setAllMapSources] = useState<MapSource[]>([]);
  const [currentLayers, setCurrentLayers] = useState<LayerProps[] | undefined>(undefined);
  const [newSourceErrors, setNewSourceErrors] = useState<MapError[]>([]);
  const [mapViewErrors, setMapViewErrors] = useState<MapError[]>([]);

  const handleMapViewError = (error: MapError) => {
    setMapViewErrors((prevErrors) => [...prevErrors, error]);
  };

  useEffect(() => {
    if (layers && layers.length > 0) {
      const layerProps = layers.map((layer) => mapLayerConfigToLayerProps(layer));
      setCurrentLayers(layerProps);
    } else {
      setCurrentLayers([]);
    }
  }, [layers]);

  useNewMapSources({
    apiService,
    layers,
    mapSources,
    allMapSources,
    isLoadingMapData,
    setAllMapSources,
    setNewSourceErrors,
  });

  const totalErrors = useMemo(
    () => [...mapErrors, ...newSourceErrors, ...mapViewErrors],
    [mapErrors, newSourceErrors, mapViewErrors],
  );

  useEffect(() => {
    onErrors(totalErrors);
  }, [totalErrors, onErrors]);

  return (
    <>
      {isLoadingMapData && <div>Loading map...</div>}
      {totalErrors.length > 0 && (
        <Box sx={{ margin: 2 }}>
          {totalErrors
            .filter((m) => m.type === 'map')
            .map((error) => (
              <Alert key={`${error.type}-${error.id}`} severity="error" sx={{ mb: 1 }}>
                <Typography variant="body2">
                  <strong>
                    Error {error.type} ({error.id}):
                  </strong>{' '}
                  {error.error.message}
                </Typography>
              </Alert>
            ))}
        </Box>
      )}
      <MapViewComponent
        sources={[...mapSources, ...allMapSources]}
        layers={currentLayers ?? []}
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={style}
        maxPitch={maxPitch}
        mapRef={mapRef}
        shouldCapture={shouldCapture}
        onMapCaptured={onMapCaptured}
        onMapError={handleMapViewError}
      />
    </>
  );
}

export default MapController;

MapController.defaultProps = {
  maxPitch: undefined,
};
