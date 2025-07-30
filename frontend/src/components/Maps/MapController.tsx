import React, { useState, useEffect, CSSProperties } from 'react';
import { MapRef } from 'react-map-gl/maplibre';
import { MapInitialViewState } from './maps.interfaces';
import type { MapViewProps } from './MapView';
import { MapDataResponse } from '../../models/map.model';
import { IApiService } from '../../services/api/IApiService';
import { useAppConfig } from '../../hooks/useAppConfig';

interface MapControllerProps {
  apiService: IApiService;
  initialViewState: MapInitialViewState;
  mapStyle: string;
  style: CSSProperties;
  maxPitch?: number;
  id: string | undefined;
  MapViewComponent: React.ComponentType<MapViewProps>;
  mapRef: React.RefObject<MapRef | null>;
  shouldCapture: boolean;
  onMapCaptured: (imageData: string | null, error?: string) => void;
}

const API_MAPS = 'maps';

function MapController({
  apiService,
  initialViewState,
  mapStyle,
  style,
  maxPitch,
  id,
  MapViewComponent,
  mapRef,
  shouldCapture,
  onMapCaptured,
}: MapControllerProps): React.ReactElement {
  const { config } = useAppConfig();
  const [mapSources, setMapSources] = useState<{ id: string; type: string; url: string }[]>([]);
  const [isLoadingMapData, setIsLoadingMapData] = useState<boolean>(true);
  const [mapDataError, setMapDataError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchMapData = async () => {
      setIsLoadingMapData(true);
      setMapDataError(null);
      try {
        if (id && config) {
          const response = await apiService.request<MapDataResponse>(`${API_MAPS}/${id}`, 'GET');
          const sources = response.layers.map((layer) => ({
            id: layer.id,
            type: 'geojson',
            url: `${config.apiBaseUrl}/dataLayers/${layer.id}/data`,
          }));
          setMapSources(sources);
        } else {
          setMapSources([]);
        }
      } catch (error) {
        setMapDataError(error as Error);
      } finally {
        setIsLoadingMapData(false);
      }
    };

    fetchMapData();
  }, [apiService, id, config]);

  return (
    <>
      {isLoadingMapData && <div>Loading map...</div>}
      <MapViewComponent
        sources={mapSources}
        layers={[]}
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={style}
        maxPitch={maxPitch}
        mapRef={mapRef}
        shouldCapture={shouldCapture}
        onMapCaptured={onMapCaptured}
      />
      {mapDataError && <p>{String(mapDataError)}</p>}
    </>
  );
}

export default MapController;

MapController.defaultProps = {
  maxPitch: undefined,
};
