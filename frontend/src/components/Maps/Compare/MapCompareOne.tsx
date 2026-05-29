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
  MapBatchData,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from '../maps.interfaces';

import { MAP_MODES } from '../../../config/config.const';
import { GeographicalBoundary } from '../../../models/municipalities.model';
import { IApiService } from '../../../services/api';
import {
  SseCallbacks,
  SseResource,
  SseResourceManager,
} from '../../../services/api/sseResourceManager';
import { getProcessedMapSource, mapLayerConfigToLayerProps } from '../../../utils/mapUtils';
import {
  BatchExecutionsProvider,
  useBatchExecutions,
} from '../../PVBatchGeneral/BatchExecutionsContext';
import MapView from '../MapView';
import MapToolbarSideBySide from './MapToolbarSideBySide';

interface MapCompareOneProps {
  readonly apiService: IApiService;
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
  readonly batchData?: MapBatchData[];
  readonly savedBatchExecutionId?: string;
}

function MapCompareOneInner({
  apiService,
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
  batchData: parentBatchData,
  savedBatchExecutionId,
}: MapCompareOneProps): React.ReactElement {
  const mapRef = useRef<MapRef | null>(null);
  const [currentLayers, setCurrentLayers] = useState<LayerConfig[]>([]);
  const [mapViewMode, setMapViewMode] = useState<string>(MAP_MODES.TWO_D_VIEW);
  const [localSources, setLocalSources] = useState<MapSource[]>(sources);
  const [localBatchData, setLocalBatchData] = useState<MapBatchData[] | undefined>(parentBatchData);
  const [isFetchingBatch, setIsFetchingBatch] = useState(false);

  const { selectedExecution, setIsBatchLoading } = useBatchExecutions();

  const sseManagerRef = useRef<SseResourceManager | undefined>(undefined);
  sseManagerRef.current ??= new SseResourceManager(apiService);
  const sseManager = sseManagerRef.current;

  useEffect(() => {
    setLocalSources(sources);
  }, [sources]);

  useEffect(() => {
    setLocalBatchData(parentBatchData);
  }, [parentBatchData]);

  const updateLocalSources = (resource: SseResource) => {
    setLocalSources((prev) => {
      const idx = prev.findIndex((s) => s.id === resource.id);
      const rawSource: MapSource = {
        id: resource.id,
        type: 'geojson',
        data: resource.data,
        attribution: resource.attribution ?? '',
      };
      const newSource = getProcessedMapSource(rawSource, layers);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = newSource;
        return updated;
      }
      return [...prev, newSource];
    });
  };

  const updateLocalBatchData = (resource: SseResource) => {
    setLocalBatchData((prev) => {
      const newBatch: MapBatchData = { id: resource.id, batch: resource.batch! };
      if (!prev) return [newBatch];
      const idx = prev.findIndex((b) => b.id === resource.id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = newBatch;
        return updated;
      }
      return [...prev, newBatch];
    });
  };

  useEffect(() => {
    if (!selectedExecution) return;

    setIsFetchingBatch(true);

    const callbacks: SseCallbacks = {
      onData: (resource: SseResource) => {
        updateLocalSources(resource);
        if (resource.batch) {
          updateLocalBatchData(resource);
        }
      },
      onError: () => {
        setIsFetchingBatch(false);
        setIsBatchLoading(false);
      },
      onComplete: () => {
        setIsFetchingBatch(false);
        setIsBatchLoading(false);
      },
    };

    sseManager.updateResourceBid(selectedExecution.layerId, selectedExecution.executionId);

    if (!sseManager.hasConnection(selectedExecution.layerId)) {
      sseManager.startFetching(
        [selectedExecution.layerId],
        callbacks,
        selectedExecution.executionId,
      );
    }

    return undefined;
  }, [selectedExecution, sseManager, setIsBatchLoading]);

  useEffect(() => {
    return () => {
      sseManager.abort();
    };
  }, [sseManager]);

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
        batchData={localBatchData}
        savedBatchExecutionId={savedBatchExecutionId}
      />
      <MapView
        key={mapKey}
        sources={localSources}
        layers={currentLayersProps ?? []}
        interactiveLayers={interactiveLayers ?? []}
        initialViewState={initialViewState}
        mapStyleData={mapStyleData}
        style={{ ...style, height: 'calc(100% - 15px)' }}
        maxPitch={mapViewMode === MAP_MODES.THREE_D_VIEW ? 85 : 0}
        mapRef={mapRef}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData || isFetchingBatch}
        onFeatureClick={onFeatureClick}
        combineBoundary={combineBoundary}
      />
    </Box>
  );
}

function MapCompareOne({
  apiService,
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
  batchData,
  savedBatchExecutionId,
}: MapCompareOneProps): React.ReactElement {
  return (
    <BatchExecutionsProvider>
      <MapCompareOneInner
        apiService={apiService}
        sources={sources}
        layers={layers}
        interactiveLayers={interactiveLayers}
        mapStyleData={mapStyleData}
        style={style}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData}
        onFeatureClick={onFeatureClick}
        onLayersChange={onLayersChange}
        is3DEnabled={is3DEnabled}
        combineBoundary={combineBoundary}
        batchData={batchData}
        savedBatchExecutionId={savedBatchExecutionId}
      />
    </BatchExecutionsProvider>
  );
}

export default MapCompareOne;

MapCompareOne.defaultProps = {
  mapStyleData: undefined,
  onFeatureClick: undefined,
  onLayersChange: undefined,
  batchData: undefined,
};
