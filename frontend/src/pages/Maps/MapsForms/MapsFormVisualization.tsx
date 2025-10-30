// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import Box from '@mui/material/Box';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapRef } from 'react-map-gl/maplibre';
import MapController from '../../../components/Maps/MapController';
import type {
  LayerConfig,
  MapError,
  MapInitialViewState,
  MapStyleInfo,
} from '../../../components/Maps/maps.interfaces';
import MapView from '../../../components/Maps/MapView';
import { useApiService } from '../../../context/ApiServiceContext';
import { GeographicalBoundary } from '../../../models/municipalities.model';
import { MAP_MODES } from '../../../config/config.const';

export interface MapsFormVisualizationProps {
  readonly id: string | undefined;
  readonly mapStyle: string | undefined;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly maxBytesForImage?: number;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly layers: LayerConfig[];
  readonly onMapControllerErrors: (errors: MapError[]) => void;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onMapStyleData: (mapStyleInfo: MapStyleInfo) => void;
  readonly currentMapMode: string;
  readonly onApplyCompareResult?: (layers: LayerConfig[]) => void;
  readonly combineBoundary: GeographicalBoundary;
  readonly on3DStatusChange: (enabled: boolean) => void;
}

function MapsFormVisualization({
  id,
  mapStyle,
  mapRef,
  shouldCapture,
  maxBytesForImage,
  onMapCaptured,
  layers,
  onMapControllerErrors,
  onFeatureClick,
  onMapStyleData,
  currentMapMode,
  onApplyCompareResult,
  combineBoundary,
  on3DStatusChange,
}: MapsFormVisualizationProps) {
  const apiService = useApiService();
  const initialViewState: MapInitialViewState = {
    zoom: 3,
    pitch: currentMapMode === MAP_MODES.THREE_D_VIEW ? 65 : 0,
    bearing: 0,
  };

  const style = { width: '100%', height: '100%' };

  return (
    <Box
      sx={{
        borderRadius: ' 0px 0px 10px 10px',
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
        layers={layers}
        MapViewComponent={MapView}
        mapRef={mapRef}
        shouldCapture={shouldCapture}
        maxBytesForImage={maxBytesForImage}
        onMapCaptured={onMapCaptured}
        onErrors={onMapControllerErrors}
        onFeatureClick={onFeatureClick}
        onMapStyleData={onMapStyleData}
        currentMapMode={currentMapMode}
        onApplyCompareResult={onApplyCompareResult}
        on3DStatusChange={on3DStatusChange}
        combineBoundary={combineBoundary}
      />
    </Box>
  );
}

MapsFormVisualization.defaultProps = {
  onFeatureClick: undefined,
  maxBytesForImage: undefined,
  onApplyCompareResult: undefined,
};

export default MapsFormVisualization;
