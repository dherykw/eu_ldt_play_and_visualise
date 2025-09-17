import { LayerProps, MapRef, StyleSpecification } from 'react-map-gl/maplibre';
import { CSSProperties } from 'react';
import { Box } from '@mui/material';
import {
  LayerConfig,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from './maps.interfaces';
import { MapViewProps } from './MapView';
import MapCompare from './Compare/MapCompare';
import { MAP_MODES } from '../../config/config.const';

export interface MapModeControllerProps {
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly sources: MapSource[];
  readonly layersTransformed: LayerProps[];
  readonly layersBBDD: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly maxPitch?: number;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly maxBytesForImage?: number;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly onMapError: (error: MapLibreErrorMessage) => void;

  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly currentMapMode: string;
}

function MapModeController({
  MapViewComponent,
  sources,
  layersTransformed,
  layersBBDD,
  interactiveLayers,
  initialViewState,
  mapStyleData,
  style,
  maxPitch,
  mapRef,
  shouldCapture,
  maxBytesForImage,
  onMapCaptured,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  currentMapMode,
}: MapModeControllerProps): React.ReactElement {
  return (
    <Box sx={{ display: 'flex', gap: 1, height: '100%', width: '100%' }}>
      {currentMapMode === MAP_MODES.COMPARE ? (
        <MapCompare
          MapViewComponent={MapViewComponent}
          sources={sources}
          layers={layersBBDD}
          interactiveLayers={interactiveLayers ?? []}
          initialViewState={initialViewState}
          mapStyleData={mapStyleData}
          style={style}
          maxPitch={maxPitch}
          onMapError={onMapError}
          isLoadingMapData={isLoadingMapData}
          onFeatureClick={onFeatureClick}
        />
      ) : (
        <MapViewComponent
          sources={sources}
          layers={layersTransformed}
          interactiveLayers={interactiveLayers ?? []}
          initialViewState={initialViewState}
          mapStyleData={mapStyleData}
          style={style}
          maxPitch={maxPitch}
          mapRef={mapRef}
          shouldCapture={shouldCapture}
          maxBytesForImage={maxBytesForImage}
          onMapCaptured={onMapCaptured}
          onMapError={onMapError}
          isLoadingMapData={isLoadingMapData}
          onFeatureClick={onFeatureClick}
        />
      )}
    </Box>
  );
}

export default MapModeController;

MapModeController.defaultProps = {
  mapStyleData: undefined,
  maxPitch: undefined,
  onFeatureClick: undefined,
  maxBytesForImage: undefined,
};
