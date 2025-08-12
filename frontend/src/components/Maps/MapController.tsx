import React, { CSSProperties, useEffect, useState } from 'react';
import { LayerProps, MapRef } from 'react-map-gl/maplibre';
import { LayerConfig, MapError, MapInitialViewState, MapSource } from './maps.interfaces';
import type { MapViewProps } from './MapView';
import { CustomError, IApiService } from '../../services/api/IApiService';
import useSourcesData from '../../hooks/useSourcesData';
import { mapLayerConfigToLayerProps } from '../../utils/mapUtils';
import fetchMissingSources from '../../utils/fetchMissingSources';

interface MapControllerProps {
  apiService: IApiService;
  initialViewState: MapInitialViewState;
  mapStyle: string;
  style: CSSProperties;
  layers: LayerConfig[];
  maxPitch?: number;
  id: string | undefined;
  MapViewComponent: React.ComponentType<MapViewProps>;
  mapRef: React.RefObject<MapRef | null>;
  shouldCapture: boolean;
  onMapCaptured: (imageData: string | null, error?: string) => void;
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
  onMapCaptured,
}: MapControllerProps): React.ReactElement {
  const { mapSources, isLoadingMapData, mapErrors } = useSourcesData(apiService, id || '');
  const [allMapSources, setAllMapSources] = useState<MapSource[]>([]);
  const [currentLayers, setCurrentLayers] = useState<LayerProps[] | undefined>(undefined);
  const [newSourceErrors, setNewSourceErrors] = useState<MapError[]>([]);

  useEffect(() => {
    if (layers && layers.length > 0) {
      const layerProps = layers.map((layer) => mapLayerConfigToLayerProps(layer));
      setCurrentLayers(layerProps);
    } else {
      setCurrentLayers([]);
    }
  }, [layers]);

  useEffect(() => {
    if (isLoadingMapData) {
      return;
    }

    const requiredSourceIds = new Set<string>();
    layers.forEach((layer) => {
      if (layer.id) {
        requiredSourceIds.add(layer.id);
      }
    });

    const existingSourceIds = new Set<string>();
    mapSources.forEach((source) => existingSourceIds.add(source.id));
    allMapSources.forEach((source) => existingSourceIds.add(source.id));

    const missingSourceIds = Array.from(requiredSourceIds).filter(
      (sourceId) => !existingSourceIds.has(sourceId),
    );

    if (missingSourceIds.length > 0) {
      setNewSourceErrors([]);

      const fetchSources = async () => {
        try {
          const { fetchedSources, errors } = await fetchMissingSources(
            apiService,
            missingSourceIds,
            existingSourceIds,
          );

          if (errors.length > 0) {
            setNewSourceErrors(errors);
          }

          if (fetchedSources.length > 0) {
            setAllMapSources((prevSources) => {
              const sourcesMap = new Map<string, MapSource>(
                prevSources.map((source) => [source.id, source]),
              );
              fetchedSources.forEach((source) => sourcesMap.set(source.id, source));
              return Array.from(sourcesMap.values());
            });
          }
        } catch (error: unknown) {
          setNewSourceErrors([
            {
              id: 'fetch-error',
              type: 'map',
              error:
                error instanceof Error
                  ? new CustomError(error.message, 'FETCH_ERROR')
                  : new CustomError('Unknown error during fetch', 'UNKNOWN_FETCH_ERROR'),
            },
          ]);
        }
      };

      fetchSources();
    }
  }, [layers, mapSources, isLoadingMapData, allMapSources, apiService]);

  const totalErrors = [...mapErrors, ...newSourceErrors];

  return (
    <>
      {isLoadingMapData && <div>Loading map...</div>}
      {totalErrors.length > 0 && (
        <div>
          {totalErrors.map((error) => (
            <p key={`${error.type}-${error.id}`}>
              Error {error.type} {error.id}: {error.error.message}
            </p>
          ))}
        </div>
      )}
      <MapViewComponent
        sources={[...mapSources, ...allMapSources]}
        layers={currentLayers ?? []}
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={style}
        maxPitch={maxPitch}
        mapRef={mapRef}
        shouldCapture={shouldCapture}
        onMapCaptured={onMapCaptured}
      />
    </>
  );
}

export default MapController;

MapController.defaultProps = {
  maxPitch: undefined,
};
