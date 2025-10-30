// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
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
import { MAP_MODES } from '../../../config/config.const';
import { GeographicalBoundary } from '../../../models/municipalities.model';

interface MapCompareOneProps {
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly sources: MapSource[];
  readonly layers: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onLayersChange?: (layers: LayerConfig[]) => void;
  readonly is3DEnabled: boolean;
  readonly combineBoundary: GeographicalBoundary;
}

function MapCompareOne({
  MapViewComponent,
  sources,
  layers,
  interactiveLayers,
  mapStyleData,
  style,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  onLayersChange,
  is3DEnabled,
  combineBoundary,
}: MapCompareOneProps): React.ReactElement {
  const mapRef = useRef<MapRef | null>(null);
  const [currentLayers, setCurrentLayers] = useState<LayerConfig[]>([]);
  const [mapViewMode, setMapViewMode] = useState<string>(MAP_MODES.TWO_D_VIEW);

  const initialViewState: MapInitialViewState = {
    zoom: 3,
    pitch: mapViewMode === MAP_MODES.THREE_D_VIEW ? 65 : 0,
    bearing: 0,
  };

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

  useEffect(() => {
    if (!is3DEnabled) {
      setMapViewMode(MAP_MODES.TWO_D_VIEW);
    }
  }, [is3DEnabled]);

  const mapKey = useMemo(() => JSON.stringify(initialViewState), [initialViewState]);

  return (
    <Box sx={{ flex: 1, height: '100%' }} data-testid="map-compare-one">
      <MapToolbarSideBySide
        layers={currentLayers}
        setLayers={setCurrentLayers}
        currentMode={mapViewMode}
        onSetMode={setMapViewMode}
        is3DEnabled={is3DEnabled}
      />
      <MapViewComponent
        key={mapKey}
        sources={sources}
        layers={currentLayersProps ?? []}
        interactiveLayers={interactiveLayers ?? []}
        initialViewState={initialViewState}
        mapStyleData={mapStyleData}
        style={{ ...style, height: 'calc(100% - 15px)' }}
        maxPitch={mapViewMode === MAP_MODES.THREE_D_VIEW ? 85 : 0}
        mapRef={mapRef}
        shouldCapture={false}
        onMapCaptured={() => {}}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData}
        onFeatureClick={onFeatureClick}
        combineBoundary={combineBoundary}
      />
    </Box>
  );
}

export default MapCompareOne;

MapCompareOne.defaultProps = {
  mapStyleData: undefined,
  onFeatureClick: undefined,
  onLayersChange: undefined,
};
