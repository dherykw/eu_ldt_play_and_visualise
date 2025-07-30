import React, { useRef, useEffect, CSSProperties, useState } from 'react';
import Map, {
  Source,
  Layer,
  SourceProps,
  LayerProps,
  NavigationControl,
  MapRef,
} from 'react-map-gl/maplibre';
import type { Map as MaplibreMap } from 'maplibre-gl';
import { LayerConfig, MapInitialViewState, SourceConfig } from './maps.interfaces';

export interface MapViewProps {
  sources: SourceConfig[];
  layers: LayerConfig[];
  initialViewState: MapInitialViewState;
  mapStyle: string;
  style: CSSProperties;
  maxPitch?: number;
  mapRef: React.RefObject<MapRef | null>;
  shouldCapture: boolean;
  onMapCaptured: (imageData: string | null, error?: string) => void;
}

const captureMapImage = (
  map: MaplibreMap,
  onMapCaptured: (imageData: string | null, error?: string) => void,
) => {
  if (!map) {
    onMapCaptured(null, 'Map instance not available for capture.');
    return;
  }

  if (!map.loaded()) {
    onMapCaptured(null, 'Map not fully loaded, delaying capture.');
    return;
  }

  try {
    const canvas = map.getCanvas();
    const imageData = canvas.toDataURL('image/png');
    onMapCaptured(imageData, undefined);
  } catch (error) {
    onMapCaptured(
      null,
      `Error capturing map image: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};

export const mapGenericSourceToSourceProps = (source: SourceConfig): SourceProps => {
  const { id, type, url, configuration } = source;

  const baseProps = { id };
  const propsWithConfig = Object.assign(baseProps, configuration);

  switch (type) {
    case 'vector':
      return {
        ...propsWithConfig,
        type: 'vector',
        url,
      };

    case 'geojson':
    default:
      return {
        ...propsWithConfig,
        type: 'geojson',
        data: url,
      };
  }
};
export const mapGenericLayerToLayerProps = (layer: LayerConfig): LayerProps => {
  const { id, type, source, configuration } = layer;
  const config = configuration as Record<string, unknown>;

  const commonProps = {
    id,
    type: type as LayerProps['type'],
    ...config,
  };

  const layersWithoutSource = ['background', 'custom'];

  if (layersWithoutSource.includes(type)) {
    const { source: omittedSource, ...restConfig } = config;
    return {
      ...commonProps,
      ...restConfig,
    } as LayerProps;
  }

  return {
    ...commonProps,
    source,
  } as LayerProps;
};

function ZoomLevelIndicator({ currentZoom }: { currentZoom: number }) {
  return (
    <div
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
  const [zoom, setZoom] = useState(initialViewState.zoom);

  const currentMapRef = mapRef || internalMapRef;

  useEffect(() => {
    const map = currentMapRef.current?.getMap();
    if (!map) return;

    if (shouldCapture && onMapCaptured) {
      const capture = () => {
        captureMapImage(map, onMapCaptured);
      };

      if (map.loaded() && !map.isMoving() && !map.isZooming() && !map.isRotating()) {
        capture();
      } else {
        map.once('idle', capture);
      }
    }
  }, [shouldCapture, onMapCaptured, currentMapRef]);

  return (
    <Map
      ref={currentMapRef}
      initialViewState={initialViewState}
      style={style}
      mapStyle={mapStyle}
      maxPitch={maxPitch}
      onMove={(event) => setZoom(event.viewState.zoom)}
    >
      {sources.map((source) => (
        // eslint-disable-next-line react/jsx-props-no-spreading
        <Source key={source.id} {...mapGenericSourceToSourceProps(source)} />
      ))}
      {layers.map((layer) => (
        // eslint-disable-next-line react/jsx-props-no-spreading
        <Layer key={layer.id} {...mapGenericLayerToLayerProps(layer)} />
      ))}
      <ZoomLevelIndicator currentZoom={zoom} />
      <NavigationControl visualizePitch={false} showCompass={false} showZoom />
    </Map>
  );
}

MapView.defaultProps = {
  maxPitch: undefined,
};

export default MapView;
