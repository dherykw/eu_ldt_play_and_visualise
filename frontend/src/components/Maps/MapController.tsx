import React, { CSSProperties } from 'react';
import { MapRef } from 'react-map-gl/maplibre';
import { MapInitialViewState } from './maps.interfaces';
import type { MapViewProps } from './MapView';
import { IApiService } from '../../services/api/IApiService';
import useSourcesData from '../../hooks/useSourcesData';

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
  const { mapSources, isLoadingMapData, mapErrors } = useSourcesData(apiService, id || '');

  return (
    <>
      {isLoadingMapData && <div>Loading map...</div>}
      {mapErrors.length > 0 && (
        <div>
          {mapErrors.map((error) => (
            <p key={`${error.type}-${error.id}`}>
              Error {error.type} {error.id}: {error.error.message}
            </p>
          ))}
        </div>
      )}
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
    </>
  );
}

export default MapController;

MapController.defaultProps = {
  maxPitch: undefined,
};
