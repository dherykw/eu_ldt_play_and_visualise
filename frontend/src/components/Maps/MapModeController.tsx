// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { LayerProps, MapRef, StyleSpecification } from 'react-map-gl/maplibre';
import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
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
import { mapLayerConfigToLayerProps } from '../../utils/mapUtils';
import { GeographicalBoundary } from '../../models/municipalities.model';

export interface MapModeControllerProps {
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly sources: MapSource[];
  readonly layers: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly maxPitch: number;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly maxBytesForImage?: number;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly onMapError: (error: MapLibreErrorMessage) => void;

  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly currentMapMode: string;
  readonly onApplyCompareResult?: (layers: LayerConfig[]) => void;
  readonly is3DEnabled: boolean;
  readonly mapKey: string;
  readonly combineBoundary: GeographicalBoundary;
}

function MapModeController({
  MapViewComponent,
  sources,
  layers,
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
  onApplyCompareResult,
  is3DEnabled,
  mapKey,
  combineBoundary,
}: MapModeControllerProps): React.ReactElement {
  const [comparedLayers, setComparedLayers] = useState<LayerConfig[] | null>(null);
  const prevModeRef = useRef(currentMapMode);

  const layersFor2D: LayerProps[] = useMemo(
    () => (comparedLayers ?? layers).map(mapLayerConfigToLayerProps),
    [layers, comparedLayers],
  );

  useEffect(() => {
    const wasCompare = prevModeRef.current === MAP_MODES.COMPARE;
    const now2D = currentMapMode === MAP_MODES.TWO_D_VIEW;
    if (wasCompare && now2D && comparedLayers && comparedLayers.length > 0) {
      onApplyCompareResult?.(comparedLayers);
      setComparedLayers(null);
    }
    prevModeRef.current = currentMapMode;
  }, [currentMapMode, comparedLayers, onApplyCompareResult]);

  return (
    <Box sx={{ display: 'flex', gap: 1, height: '100%', width: '100%' }}>
      {currentMapMode === MAP_MODES.COMPARE && (
        <MapCompare
          MapViewComponent={MapViewComponent}
          sources={sources}
          layers={layers}
          interactiveLayers={interactiveLayers ?? []}
          mapStyleData={mapStyleData}
          style={style}
          onMapError={onMapError}
          isLoadingMapData={isLoadingMapData}
          onFeatureClick={onFeatureClick}
          onComparedLayersChange={setComparedLayers}
          is3DEnabled={is3DEnabled}
          combineBoundary={combineBoundary}
        />
      )}
      <Box
        sx={{
          display: currentMapMode === MAP_MODES.COMPARE ? 'none' : 'block',
          height: '100%',
          width: '100%',
        }}
      >
        <MapViewComponent
          key={mapKey}
          sources={sources}
          layers={layersFor2D ?? []}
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
          combineBoundary={combineBoundary}
        />
      </Box>
    </Box>
  );
}

export default MapModeController;

MapModeController.defaultProps = {
  mapStyleData: undefined,
  onFeatureClick: undefined,
  maxBytesForImage: undefined,
  onApplyCompareResult: undefined,
};
