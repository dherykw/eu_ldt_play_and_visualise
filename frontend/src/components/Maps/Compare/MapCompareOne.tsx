import { Box } from '@mui/material';
import { StyleSpecification } from 'maplibre-gl';
import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { LayerProps, MapRef } from 'react-map-gl/maplibre';
import {
  LayerConfig,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from '../maps.interfaces';

import { mapLayerConfigToLayerProps } from '../../../utils/mapUtils';
import { MapViewProps } from '../MapView';
import MapToolbarSideBySide from './MapToolbarSideBySide';

interface MapCompareOneProps {
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly sources: MapSource[];
  readonly layers: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly maxPitch?: number;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onLayersChange?: (layers: LayerConfig[]) => void;
}

function MapCompareOne({
  MapViewComponent,
  sources,
  layers,
  interactiveLayers,
  initialViewState,
  mapStyleData,
  style,
  maxPitch,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  onLayersChange,
}: MapCompareOneProps): React.ReactElement {
  const mapRef = useRef<MapRef | null>(null);
  const [currentLayers, setCurrentLayers] = useState<LayerConfig[]>([]);

  useEffect(() => {
    setCurrentLayers(layers);
  }, [layers]);

  useEffect(() => {
    onLayersChange?.(currentLayers);
  }, [currentLayers, onLayersChange]);

  const currentLayersProps: LayerProps[] = useMemo(
    () => currentLayers?.map((layer) => mapLayerConfigToLayerProps(layer)),
    [currentLayers],
  );

  return (
    <Box sx={{ flex: 1, height: '100%' }} data-testid="map-compare-one">
      <MapToolbarSideBySide layers={currentLayers} setLayers={setCurrentLayers} />
      <MapViewComponent
        sources={sources}
        layers={currentLayersProps ?? []}
        interactiveLayers={interactiveLayers ?? []}
        initialViewState={initialViewState}
        mapStyleData={mapStyleData}
        style={{ ...style, height: 'calc(100% - 15px)' }}
        maxPitch={maxPitch}
        mapRef={mapRef}
        shouldCapture={false}
        onMapCaptured={() => {}}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData}
        onFeatureClick={onFeatureClick}
      />
    </Box>
  );
}

export default MapCompareOne;

MapCompareOne.defaultProps = {
  mapStyleData: undefined,
  maxPitch: undefined,
  onFeatureClick: undefined,
  onLayersChange: undefined,
};
