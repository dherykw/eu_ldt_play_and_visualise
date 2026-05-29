// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { Box } from '@mui/material';
import { CSSProperties, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { LayerProps, MapRef, StyleSpecification } from 'react-map-gl/maplibre';
import { MAP_MODES } from '../../config/config.const';
import { LayerBids } from '../../hooks/useSseResources';
import { GeographicalBoundary } from '../../models/municipalities.model';
import { IApiService } from '../../services/api';
import { mapLayerConfigToLayerProps } from '../../utils/mapUtils';
import MapCompare from './Compare/MapCompare';
import {
  LayerConfig,
  MapBatchData,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from './maps.interfaces';
import MapView from './MapView';

const FirstPersonController = lazy(() =>
  import('../FirstPersonView/FirstPersonController').then((module) => ({
    default: module.FirstPersonController,
  })),
);

export interface MapModeControllerProps {
  readonly apiService: IApiService;
  readonly sources: MapSource[];
  readonly layers: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly maxPitch: number;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly onMapError: (error: MapLibreErrorMessage) => void;

  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly currentMapMode: string;
  readonly onApplyCompareResult?: (layers: LayerConfig[]) => void;
  readonly is3DEnabled: boolean;
  readonly mapKey: string;
  readonly combineBoundary: GeographicalBoundary;
  readonly batchData?: MapBatchData[];
  readonly bids?: LayerBids;
}

function MapModeController({
  apiService,
  sources,
  layers,
  interactiveLayers,
  initialViewState,
  mapStyleData,
  style,
  maxPitch,
  mapRef,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  currentMapMode,
  onApplyCompareResult,
  is3DEnabled,
  mapKey,
  combineBoundary,
  batchData,
  bids,
}: MapModeControllerProps): React.ReactElement {
  const [comparedLayers, setComparedLayers] = useState<LayerConfig[] | null>(null);
  const prevModeRef = useRef(currentMapMode);

  const layersFor2D: LayerProps[] = useMemo(
    () => (comparedLayers ?? layers).map((layer) => mapLayerConfigToLayerProps(layer, bids)),
    [layers, comparedLayers, bids],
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
          key={mapKey}
          apiService={apiService}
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
          batchData={batchData}
        />
      )}
      {currentMapMode !== MAP_MODES.FIRST_PERSON_VIEW && (
        <Box
          sx={{
            display: currentMapMode === MAP_MODES.COMPARE ? 'none' : 'block',
            height: '100%',
            width: '100%',
          }}
        >
          <MapView
            key={mapKey}
            sources={sources}
            layers={layersFor2D ?? []}
            interactiveLayers={interactiveLayers ?? []}
            initialViewState={initialViewState}
            mapStyleData={mapStyleData}
            style={style}
            maxPitch={maxPitch}
            mapRef={mapRef}
            onMapError={onMapError}
            isLoadingMapData={isLoadingMapData}
            onFeatureClick={onFeatureClick}
            combineBoundary={combineBoundary}
          />
        </Box>
      )}
      {currentMapMode === MAP_MODES.FIRST_PERSON_VIEW && (
        <Box
          sx={{
            height: '100%',
            width: '100%',
          }}
        >
          <Suspense fallback={<></>}>
            <FirstPersonController
              layers={layers}
              sources={sources}
              onError={onMapError}
              onFeatureClick={onFeatureClick}
              combineBoundary={combineBoundary}
            />
          </Suspense>
        </Box>
      )}
    </Box>
  );
}

export default MapModeController;

MapModeController.defaultProps = {
  mapStyleData: undefined,
  onFeatureClick: undefined,
  onApplyCompareResult: undefined,
  batchData: undefined,
};
