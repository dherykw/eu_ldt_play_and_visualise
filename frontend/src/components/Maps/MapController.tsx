import { useState, useEffect, CSSProperties, useMemo } from 'react';
import { MapInitialViewState } from './MapView';
import type { MapViewProps } from './MapView';
import { useLayerManager } from '../../hooks/useLayerManager';
import { MapDataResponse, LayerIdentifier } from '../../models/map.model';
import { IApiService } from '../../services/api/IApiService';

interface MapControllerProps {
  apiService: IApiService;
  initialViewState: MapInitialViewState;
  mapStyle: string;
  style: CSSProperties;
  maxPitch?: number;
  id: string | undefined;
  MapViewComponent: React.ComponentType<MapViewProps>;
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
}: MapControllerProps): React.ReactElement {
  const [layerStubs, setLayerStubs] = useState<LayerIdentifier[]>([]);
  const [isLoadingMapData, setIsLoadingMapData] = useState<boolean>(true);
  const [mapDataError, setMapDataError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchMapData = async () => {
      setIsLoadingMapData(true);
      setMapDataError(null);
      try {
        if (id) {
          const response = await apiService.request<MapDataResponse>(`${API_MAPS}/${id}`, 'GET');
          setLayerStubs(response.layers);
        } else {
          setLayerStubs([]);
        }
      } catch (error) {
        setMapDataError(error as Error);
      } finally {
        setIsLoadingMapData(false);
      }
    };

    fetchMapData();
  }, [apiService, id]);

  const {
    sources,
    layers,
    errors,
    isLoading: isLoadingManagedLayers,
  } = useLayerManager(apiService, layerStubs);

  const overallLoading = useMemo(
    () => isLoadingMapData || isLoadingManagedLayers,
    [isLoadingMapData, isLoadingManagedLayers],
  );

  const overallErrors = useMemo(() => {
    const initialErrorMessages = mapDataError
      ? [{ layerId: 'initial', message: mapDataError.message }]
      : [];
    return [...initialErrorMessages, ...errors];
  }, [mapDataError, errors]);

  if (overallLoading) {
    return <div>Loading map...</div>;
  }

  if (overallErrors.length > 0) {
    return (
      <div>
        Error loading map:
        <ul>
          {overallErrors.map((err, index) => (
            <li key={err.layerId || index}>
              {err.layerId ? `Layer ${err.layerId}: ` : ''}
              {err.message}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <MapViewComponent
      sources={sources}
      layers={layers}
      initialViewState={initialViewState}
      mapStyle={mapStyle}
      style={style}
      maxPitch={maxPitch}
    />
  );
}

export default MapController;

MapController.defaultProps = {
  maxPitch: undefined,
};
