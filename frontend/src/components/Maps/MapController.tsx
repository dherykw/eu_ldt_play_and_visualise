import React, { CSSProperties, useEffect, useState } from 'react';
import { LayerProps, MapRef } from 'react-map-gl/maplibre';
import { LayerConfig, MapInitialViewState } from './maps.interfaces';
import type { MapViewProps } from './MapView';
import { IApiService } from '../../services/api/IApiService';
import useSourcesData from '../../hooks/useSourcesData';
import { mapLayerConfigToLayerProps } from '../../utils/mapUtils';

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
  const [currentLayers, setCurrentLayers] = useState<LayerProps[] | undefined>(undefined);

  useEffect(() => {
    if (layers && layers.length > 0) {
      const layerProps = layers.map((layer) => mapLayerConfigToLayerProps(layer));
      setCurrentLayers(layerProps);
    } else {
      setCurrentLayers([]);
    }
  }, [layers]);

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
