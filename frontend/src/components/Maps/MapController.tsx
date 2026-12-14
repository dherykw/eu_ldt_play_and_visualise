// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { Alert, Box, Typography } from '@mui/material';
import React, { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapRef, StyleSpecification } from 'react-map-gl/maplibre';
import { MAP_MODES } from '../../config/config.const';
import useMapData from '../../hooks/useMapData';
import useProcessedMapSources from '../../hooks/useProcessedMapSources';
import { GeographicalBoundary } from '../../models/municipalities.model';
import { CustomError, IApiService } from '../../services/api';
import { getUniqueErrorMessages } from '../../utils/mapLibreErrorsManager';
import { getMapStyleInfo } from '../../utils/mapUtils';
import { useBatchExecutions } from '../PVBatchGeneral/BatchExecutionsContext';
import PVButton from '../PVButton/PVButton';
import MapModeController from './MapModeController';
import {
  LayerConfig,
  MapBatchData,
  MapError,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapStyleInfo,
} from './maps.interfaces';

interface MapControllerProps {
  readonly apiService: IApiService;
  readonly initialViewState: MapInitialViewState;
  readonly mapStyle: string | undefined;
  readonly style: CSSProperties;
  readonly layers: LayerConfig[];
  readonly id: string | undefined;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly onErrors: (errors: MapError[]) => void;
  readonly onBatchData?: (batchData: MapBatchData[]) => void;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onMapStyleData: (mapStyleInfo: MapStyleInfo) => void;
  readonly currentMapMode: string;
  readonly onApplyCompareResult?: (layers: LayerConfig[]) => void;
  readonly on3DStatusChange: (enabled: boolean) => void;
  readonly onFirstPersonViewStatusChange: (enabled: boolean) => void;
  readonly combineBoundary: GeographicalBoundary;
}

const fetchMapStyleSSE = (
  apiService: IApiService,
  mapStyleId: string,
  signal: AbortSignal,
): Promise<StyleSpecification> => {
  const resourceName = `dataLayers/${mapStyleId}/updateLayer?type=base`;
  let connection: EventSource | undefined;
  let abort: (() => void) | undefined;

  const pending = new Promise<StyleSpecification>((resolve, reject) => {
    abort = () => reject(new DOMException('Map style subscription cancelled', 'AbortError'));
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener('abort', abort, { once: true });

    const handleMessage = (event: MessageEvent) => {
      try {
        const responseData = JSON.parse(event.data);
        if (responseData.errors && responseData.errors.length > 0) {
          reject(new CustomError(responseData.errors.join(', '), 'API_RESPONSE_ERROR'));
        } else if (responseData.data) {
          resolve(responseData.data);
        } else if (responseData.message === 'done') {
          reject(new CustomError('Map style stream ended without a style', 'API_RESPONSE_ERROR'));
        }
      } catch {
        reject(new CustomError('Failed to parse SSE data', 'PARSE_ERROR'));
      }
    };

    const handleError = () =>
      reject(new CustomError('SSE connection error occurred', 'CONNECTION_ERROR'));
    connection = apiService.subscribeToSse(resourceName, handleMessage, handleError);
  });

  return pending.finally(() => {
    if (abort) signal.removeEventListener('abort', abort);
    connection?.close();
  });
};

const getErrorAlertSx = (mode: string) => {
  const isCompareMode = mode === MAP_MODES.COMPARE;

  const baseStyles = {
    zIndex: 1000,
    maxWidth: 'calc(100% - 32px)',
    minWidth: 300,
  };

  const positioningStyles = isCompareMode
    ? {
        position: 'relative' as const,
        margin: '0 auto',
        marginBottom: 2,
        width: 'fit-content',
      }
    : {
        position: 'absolute' as const,
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
      };

  return {
    ...baseStyles,
    ...positioningStyles,
  };
};

function MapController({
  apiService,
  initialViewState,
  mapStyle,
  style,
  layers,
  id,
  mapRef,
  onErrors,
  onBatchData,
  onFeatureClick,
  onMapStyleData,
  currentMapMode,
  onApplyCompareResult,
  on3DStatusChange,
  onFirstPersonViewStatusChange,
  combineBoundary,
}: MapControllerProps): React.ReactElement {
  const additionalLayerIds = useMemo(() => {
    return layers.map((layer) => layer.id).filter((id): id is string => Boolean(id));
  }, [layers]);

  const { selectedExecutions, setIsBatchLoading } = useBatchExecutions();

  const bids = Object.keys(selectedExecutions).length > 0 ? selectedExecutions : undefined;

  const { mapSources, isLoadingMapData, mapErrors, batchData } = useMapData(
    apiService,
    id ?? '',
    additionalLayerIds,
    bids,
  );
  const [interactiveLayers, setInteractiveLayers] = useState<string[] | undefined>(undefined);
  const [mapViewErrors, setMapViewErrors] = useState<MapLibreErrorMessage[]>([]);
  const [resolvedMapStyleData, setResolvedMapStyleData] = useState<StyleSpecification | undefined>(
    undefined,
  );
  const [isMapStyleLoading, setIsMapStyleLoading] = useState(false);
  const [mapStyleError, setMapStyleError] = useState<MapError | undefined>(undefined);
  const [retryKey, setRetryKey] = useState(0);
  const { t } = useTranslation();
  const [is3DEnabled, setIs3DEnabled] = useState(false);
  const isFirstRender = useRef(true);
  const prevIsLoadingMapDataRef = useRef(isLoadingMapData);

  useEffect(() => {
    const wasLoading = prevIsLoadingMapDataRef.current;
    prevIsLoadingMapDataRef.current = isLoadingMapData;

    if (wasLoading && !isLoadingMapData && Object.keys(selectedExecutions).length > 0) {
      setIsBatchLoading(false);
    }
  }, [isLoadingMapData, selectedExecutions, setIsBatchLoading]);

  const handleMapViewError = (error: MapLibreErrorMessage) => {
    setMapViewErrors([error]);
  };

  const handleClearInternalErrors = () => {
    setMapViewErrors([]);
    setRetryKey((prevKey) => prevKey + 1);
  };

  useEffect(() => {
    if (layers && layers.length > 0) {
      const interactiveLayerIds = layers
        .filter((layer) => layer.configuration.interactive === 'true')
        .map((layer) => layer.configuration.key);
      setInteractiveLayers(interactiveLayerIds);
      const styleLayers = resolvedMapStyleData?.layers;
      const style3D = styleLayers ? styleLayers.some((l) => l.type === 'fill-extrusion') : false;
      const layer3D = layers.some(
        (l) =>
          l.configuration.type === 'fill-extrusion' && Boolean(l.configuration.visibility) === true,
      );
      setIs3DEnabled(style3D || layer3D);
      on3DStatusChange(style3D || layer3D);
      onFirstPersonViewStatusChange(layer3D);
    }
  }, [layers]);

  const loadMapStyle = useCallback(async (signal: AbortSignal) => {
    if (typeof mapStyle !== 'string' || mapStyle.trim() === '') {
      setResolvedMapStyleData(undefined);
      setIsMapStyleLoading(false);
      return;
    }

    setIsMapStyleLoading(true);
    setMapStyleError(undefined);

    try {
      const styleData = await fetchMapStyleSSE(apiService, mapStyle, signal);
      if (signal.aborted) return;
      const enable3D = styleData.layers?.some((l) => l.type === 'fill-extrusion') ?? false;
      const layer3D = layers.some((l) => l.configuration.type === 'fill-extrusion') ?? false;
      setIs3DEnabled(enable3D || layer3D);
      on3DStatusChange(enable3D || layer3D);
      setResolvedMapStyleData(styleData);
      setMapStyleError(undefined);
    } catch (error: unknown) {
      if (signal.aborted) return;
      let customError: CustomError;
      if (error instanceof CustomError) {
        customError = error;
      } else {
        customError = new CustomError('Unknown error', 'UNKNOWN_ERROR');
      }
      setMapStyleError({
        type: 'map',
        id: 'map-style-fetch-error',
        error: customError,
      });
      setResolvedMapStyleData(undefined);
    } finally {
      if (!signal.aborted) setIsMapStyleLoading(false);
    }
  }, [apiService, mapStyle]);

  useEffect(() => {
    const controller = new AbortController();
    void loadMapStyle(controller.signal);
    return () => controller.abort();
  }, [loadMapStyle, retryKey]);

  useEffect(() => {
    if (resolvedMapStyleData) {
      const mapStyleInfo = getMapStyleInfo(resolvedMapStyleData);
      onMapStyleData(mapStyleInfo);
    }
  }, [resolvedMapStyleData, onMapStyleData]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setMapViewErrors([]);
    setRetryKey((prevKey) => prevKey + 1);
  }, [currentMapMode]);

  const errorsDisplayedInternally = useMemo(
    () => getUniqueErrorMessages(mapViewErrors),
    [mapViewErrors],
  );

  const errorsToPropagate = useMemo(() => {
    const allErrors: MapError[] = [...mapErrors];
    if (mapStyleError) {
      allErrors.unshift(mapStyleError);
    }
    return allErrors;
  }, [mapStyleError, mapErrors]);

  useEffect(() => {
    onErrors(errorsToPropagate);
  }, [errorsToPropagate, onErrors]);

  useEffect(() => {
    if (onBatchData) {
      onBatchData(batchData);
    }
  }, [batchData, onBatchData]);

  const mapKey = useMemo(
    () => JSON.stringify({ ...initialViewState, retryKey }),
    [initialViewState, retryKey],
  );

  const processedSources = useProcessedMapSources(mapSources, layers, bids);

  return (
    <Box
      sx={{
        ...style,
        position: 'relative',
      }}
    >
      {errorsDisplayedInternally.length > 0 && (
        <Box sx={getErrorAlertSx(currentMapMode)} data-testid="map-errors-list">
          {errorsDisplayedInternally.map((error) => (
            <Alert
              key={`${error.type}${error.domain}`}
              severity="error"
              sx={{ mb: 1, alignItems: 'center', display: 'flex', justifyContent: 'space-between' }}
              data-testid="map-error"
              action={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PVButton
                    onClick={handleClearInternalErrors}
                    variants={{ type: 'primary', scope: 'error' }}
                  >
                    {t('errorBoundary.retryButton')}
                  </PVButton>
                </Box>
              }
            >
              <Typography variant="body2">
                {t(`domains.maps.errors.${error.type}`)} {error.domain ? `(${error.domain})` : ''}
              </Typography>
            </Alert>
          ))}
        </Box>
      )}
      <MapModeController
        apiService={apiService}
        sources={processedSources}
        layers={layers}
        interactiveLayers={interactiveLayers ?? []}
        initialViewState={initialViewState}
        mapStyleData={resolvedMapStyleData}
        style={style}
        maxPitch={currentMapMode === MAP_MODES.THREE_D_VIEW ? 85 : 0}
        mapRef={mapRef}
        onMapError={handleMapViewError}
        isLoadingMapData={isLoadingMapData || isMapStyleLoading}
        onFeatureClick={(properties) => {
          const filtered = Object.fromEntries(
            Object.entries(properties ?? {}).filter(([key]) => !key.startsWith('pv-color-')),
          );
          onFeatureClick?.(filtered);
        }}
        currentMapMode={currentMapMode}
        onApplyCompareResult={onApplyCompareResult}
        is3DEnabled={is3DEnabled}
        mapKey={mapKey}
        combineBoundary={combineBoundary}
        batchData={batchData}
        bids={bids}
      />
    </Box>
  );
}

export default MapController;

MapController.defaultProps = {
  onBatchData: undefined,
  onFeatureClick: undefined,
  onApplyCompareResult: undefined,
};
