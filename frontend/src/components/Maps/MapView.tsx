import React, { useRef, useEffect, CSSProperties, useState } from 'react';
import Map, {
  Source,
  Layer,
  NavigationControl,
  MapRef,
  LayerProps,
  StyleSpecification,
} from 'react-map-gl/maplibre';
import * as GeoJSON from 'geojson';
import { MapInitialViewState, MapSource, MapError } from './maps.interfaces';
import useMapCapture from '../../hooks/useMapCapture';

export const DEFAULT_MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

export interface MapViewProps {
  readonly sources: MapSource[];
  readonly layers: LayerProps[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData: StyleSpecification | undefined;
  readonly style: CSSProperties;
  readonly maxPitch?: number;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly onMapError: (error: MapError) => void;
  readonly isLoadingMapData: boolean;
}

function ZoomLevelIndicator({ currentZoom }: { readonly currentZoom: number }) {
  return (
    <div
      data-testid="zoom-level-indicator"
      className="map-zoom-level-indicator"
      style={{
        position: 'absolute',
        top: 10,
        right: 50,
        background: 'rgba(0, 0, 0, 0.5)',
        color: 'white',
        padding: '5px 10px',
        borderRadius: 4,
        fontSize: 14,
      }}
    >
      Zoom: {currentZoom.toFixed(2)}
    </div>
  );
}

function MapView({
  sources,
  layers,
  initialViewState,
  mapStyleData,
  style,
  maxPitch,
  mapRef,
  shouldCapture,
  onMapCaptured,
  onMapError,
  isLoadingMapData,
}: MapViewProps) {
  const internalMapRef = useRef<MapRef | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(initialViewState.zoom);

  const { imageUrl, captureMap, error: captureError } = useMapCapture();

  const currentMapRef = mapRef || internalMapRef;

  useEffect(() => {
    if (shouldCapture) {
      captureMap(mapContainerRef.current);
    }
  }, [shouldCapture, captureMap]);

  useEffect(() => {
    if (imageUrl ?? captureError) {
      onMapCaptured(imageUrl, captureError ? captureError.message : undefined);
    }
  }, [imageUrl, captureError, onMapCaptured]);

  return (
    <div
      ref={mapContainerRef}
      style={{ ...style, position: 'relative' }}
      data-testid="map-view-container"
    >
      {isLoadingMapData && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            width: '100%',
            textAlign: 'center',
            zIndex: -1,
          }}
        >
          Loading map...
        </div>
      )}
      <Map
        ref={currentMapRef}
        initialViewState={initialViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={mapStyleData ?? DEFAULT_MAP_STYLE}
        maxPitch={maxPitch}
        onMove={(event) => setZoom(event.viewState.zoom)}
        canvasContextAttributes={{ preserveDrawingBuffer: true }}
        renderWorldCopies={false}
        onError={(e) => {
          const mapError = {
            type: 'map' as MapError['type'],
            id: 'map-load-error',
            error: {
              message: e.error?.message || 'Unknown map error',
              code: 'map-load-error',
              name: e.error?.name || 'MapError',
            },
          };
          onMapError(mapError);
        }}
      >
        {sources.map((source) => (
          <Source
            key={source.id}
            id={source.id}
            type={source.type}
            data={source.data as GeoJSON.GeoJSON}
          />
        ))}
        {layers?.map((layer) => (
          // eslint-disable-next-line react/jsx-props-no-spreading
          <Layer key={`${layer.id}-${layer.type}`} {...layer} id={`${layer.id}-${layer.type}`} />
        ))}
        <ZoomLevelIndicator currentZoom={zoom} />
        <NavigationControl visualizePitch showCompass showZoom position="top-right" />
      </Map>
    </div>
  );
}

MapView.defaultProps = {
  maxPitch: undefined,
};

export default MapView;
