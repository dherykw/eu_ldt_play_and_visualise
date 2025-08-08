import React, { useRef, useEffect, CSSProperties, useState } from 'react';
import Map, { Source, Layer, NavigationControl, MapRef } from 'react-map-gl/maplibre';
import * as GeoJSON from 'geojson';
import { LayerConfig, MapInitialViewState, MapSource } from './maps.interfaces';
import useMapCapture from '../../hooks/useMapCapture';
import mapGenericLayerToLayerProps from '../../utils/mapUtils';

export interface MapViewProps {
  sources: MapSource[];
  layers: LayerConfig[];
  initialViewState: MapInitialViewState;
  mapStyle: string;
  style: CSSProperties;
  maxPitch?: number;
  mapRef: React.RefObject<MapRef | null>;
  shouldCapture: boolean;
  onMapCaptured: (imageData: string | null, error?: string) => void;
}

function ZoomLevelIndicator({ currentZoom }: { currentZoom: number }) {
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
  mapStyle,
  style,
  maxPitch,
  mapRef,
  shouldCapture,
  onMapCaptured,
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
    if (imageUrl || captureError) {
      onMapCaptured(imageUrl, captureError ? captureError.message : undefined);
    }
  }, [imageUrl, captureError, onMapCaptured]);

  return (
    <div ref={mapContainerRef} style={style} data-testid="map-view-container">
      <Map
        ref={currentMapRef}
        initialViewState={initialViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={mapStyle}
        maxPitch={maxPitch}
        onMove={(event) => setZoom(event.viewState.zoom)}
        canvasContextAttributes={{ preserveDrawingBuffer: true }}
      >
        {sources.map((source) => (
          <Source
            key={source.id}
            id={source.id}
            type={source.type}
            data={source.data as GeoJSON.GeoJSON}
          />
        ))}
        {layers.map((layer) => (
          <Layer
            key={layer.id}
            // eslint-disable-next-line react/jsx-props-no-spreading
            {...mapGenericLayerToLayerProps(layer)}
          />
        ))}
        <ZoomLevelIndicator currentZoom={zoom} />
        <NavigationControl visualizePitch={false} showCompass={false} showZoom />
      </Map>
    </div>
  );
}

MapView.defaultProps = {
  maxPitch: undefined,
};

export default MapView;
