import { Alert, Box, Typography } from '@mui/material';
import React, { CSSProperties, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapRef, StyleSpecification } from 'react-map-gl/maplibre';
import useNewMapSources from '../../hooks/useNewMapSources';
import useSourcesData from '../../hooks/useSourcesData';
import { CustomError, IApiService } from '../../services/api';
import { getUniqueErrorMessages } from '../../utils/mapLibreErrorsManager';
import { getMapStyleInfo } from '../../utils/mapUtils';
import PVButton from '../PVButton/PVButton';
import MapModeController from './MapModeController';
import {
  LayerConfig,
  MapError,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
  MapStyleInfo,
} from './maps.interfaces';
import type { MapViewProps } from './MapView';

interface MapControllerProps {
  readonly apiService: IApiService;
  readonly initialViewState: MapInitialViewState;
  readonly mapStyle: string | undefined;
  readonly style: CSSProperties;
  readonly layers: LayerConfig[];
  readonly maxPitch?: number;
  readonly id: string | undefined;
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly maxBytesForImage?: number;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly onErrors: (errors: MapError[]) => void;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onMapStyleData: (mapStyleInfo: MapStyleInfo) => void;
  readonly currentMapMode: string;
  readonly onApplyCompareResult?: (layers: LayerConfig[]) => void;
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
  maxBytesForImage,
  onMapCaptured,
  onErrors,
  onFeatureClick,
  onMapStyleData,
  currentMapMode,
  onApplyCompareResult,
}: MapControllerProps): React.ReactElement {
  const { mapSources, isLoadingMapData, mapErrors } = useSourcesData(apiService, id ?? '');
  const [allMapSources, setAllMapSources] = useState<MapSource[]>([]);
  const [interactiveLayers, setInteractiveLayers] = useState<string[] | undefined>(undefined);
  const [newSourceErrors, setNewSourceErrors] = useState<MapError[]>([]);
  const [mapViewErrors, setMapViewErrors] = useState<MapLibreErrorMessage[]>([]);
  const [resolvedMapStyleData, setResolvedMapStyleData] = useState<StyleSpecification | undefined>(
    undefined,
  );
  const [isMapStyleLoading, setIsMapStyleLoading] = useState(false);
  const [mapStyleError, setMapStyleError] = useState<MapError | undefined>(undefined);
  const [retryKey, setRetryKey] = useState(0);
  const { t } = useTranslation();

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
    }
  }, [layers]);

  useEffect(() => {
    const fetchStyle = async () => {
      if (typeof mapStyle === 'string' && mapStyle.trim() !== '') {
        setIsMapStyleLoading(true);
        setMapStyleError(undefined);
        try {
          const apiUrl = `dataLayers/${mapStyle}/data?type=base`;
          const responseData = await apiService.request<{
            data: StyleSpecification;
            errors?: string[];
          }>(apiUrl, 'get');

          if (responseData.errors && responseData.errors.length > 0) {
            const errorMessage = responseData.errors.join(', ');
            setMapStyleError({
              type: 'map',
              id: 'map-style-fetch-error',
              error: new CustomError(errorMessage, 'API_RESPONSE_ERROR'),
            });
            setResolvedMapStyleData(undefined);
          } else {
            setMapStyleError(undefined);
            setResolvedMapStyleData(responseData.data);
          }
        } catch (error: unknown) {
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
          setIsMapStyleLoading(false);
        }
      } else {
        setResolvedMapStyleData(undefined);
      }
    };

    fetchStyle();
  }, [mapStyle, apiService, onMapStyleData, retryKey]);

  useEffect(() => {
    if (resolvedMapStyleData && onMapStyleData) {
      const mapStyleInfo = getMapStyleInfo(resolvedMapStyleData);
      onMapStyleData(mapStyleInfo);
    }
  }, [resolvedMapStyleData, onMapStyleData]);

  useNewMapSources({
    apiService,
    layers,
    mapSources,
    allMapSources,
    isLoadingMapData,
    setAllMapSources,
    setNewSourceErrors,
  });

  const errorsDisplayedInternally = useMemo(
    () => getUniqueErrorMessages(mapViewErrors),
    [mapViewErrors],
  );

  const errorsToPropagate = useMemo(() => {
    if (mapStyleError) {
      return [mapStyleError, ...newSourceErrors, ...mapErrors];
    }
    return [...newSourceErrors, ...mapErrors];
  }, [mapStyleError, newSourceErrors, mapErrors]);

  useEffect(() => {
    onErrors(errorsToPropagate);
  }, [errorsToPropagate, onErrors]);

  return (
    <>
      {errorsDisplayedInternally.length > 0 && (
        <Box sx={{ margin: 2 }} data-testid="map-errors-list">
          {errorsDisplayedInternally.map((error) => (
            <Alert
              key={error.id}
              severity="error"
              sx={{ mb: 1, alignItems: 'center', display: 'flex', justifyContent: 'space-between' }}
              data-testid="map-error"
              action={
                // eslint-disable-next-line react/jsx-wrap-multilines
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
              <Typography variant="body2">{error.message}</Typography>
            </Alert>
          ))}
        </Box>
      )}
      <MapModeController
        MapViewComponent={MapViewComponent}
        sources={[...mapSources, ...allMapSources]}
        layers={layers}
        interactiveLayers={interactiveLayers ?? []}
        initialViewState={initialViewState}
        mapStyleData={resolvedMapStyleData}
        style={style}
        maxPitch={maxPitch}
        mapRef={mapRef}
        shouldCapture={shouldCapture}
        maxBytesForImage={maxBytesForImage}
        onMapCaptured={onMapCaptured}
        onMapError={handleMapViewError}
        isLoadingMapData={isLoadingMapData || isMapStyleLoading}
        onFeatureClick={onFeatureClick}
        currentMapMode={currentMapMode}
        onApplyCompareResult={onApplyCompareResult}
      />
    </>
  );
}

export default MapController;

MapController.defaultProps = {
  maxPitch: undefined,
  onFeatureClick: undefined,
  maxBytesForImage: undefined,
  onApplyCompareResult: undefined,
};
