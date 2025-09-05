import Box from '@mui/material/Box';
import 'maplibre-gl/dist/maplibre-gl.css';
import React, { useMemo } from 'react';
import { MapRef } from 'react-map-gl/maplibre';
import MapController from '../../../components/Maps/MapController';
import type {
  LayerConfig,
  MapError,
  MapInitialViewState,
} from '../../../components/Maps/maps.interfaces';
import MapView from '../../../components/Maps/MapView';
import { useApiService } from '../../../context/ApiServiceContext';

export interface MapsFormVisualizationProps {
  readonly id: string | undefined;
  readonly mapStyle: string | undefined;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly layers: LayerConfig[];
  readonly onMapControllerErrors: (errors: MapError[]) => void;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
}

function MapsFormVisualization({
  id,
  mapStyle,
  mapRef,
  shouldCapture,
  onMapCaptured,
  layers,
  onMapControllerErrors,
  onFeatureClick,
}: MapsFormVisualizationProps) {
  const apiService = useApiService();
  const initialViewState: MapInitialViewState = {
    longitude: 18.0,
    latitude: 48.9,
    zoom: 3,
    pitch: 0,
    bearing: 0,
  };

  const style = { width: '100%', height: '100%' };

  const currentLayers = useMemo(() => {
    const mappedLayers = layers.map((layer) => ({ ...layer }));
    return mappedLayers;
  }, [layers]);

  return (
    <Box
      sx={{
        borderRadius: '10px',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'auto',
      }}
    >
      <MapController
        id={id}
        apiService={apiService}
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={style}
        layers={currentLayers}
        maxPitch={85}
        MapViewComponent={MapView}
        mapRef={mapRef}
        shouldCapture={shouldCapture}
        onMapCaptured={onMapCaptured}
        onErrors={onMapControllerErrors}
        onFeatureClick={onFeatureClick}
      />
    </Box>
  );
}

MapsFormVisualization.defaultProps = {
  onFeatureClick: undefined,
};

export default MapsFormVisualization;
