import { CSSProperties } from 'react';
import Map, {
  Source,
  Layer,
  SourceProps,
  LayerProps,
  NavigationControl,
} from 'react-map-gl/maplibre';
import { SourceConfig, GenericLayerConfig } from '../../hooks/useLayerManager';

export type MapInitialViewState = {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch?: number;
  bearing?: number;
};

interface MapViewProps {
  sources: SourceConfig[];
  layers: GenericLayerConfig[];
  initialViewState: MapInitialViewState;
  mapStyle: string;
  style: CSSProperties;
  maxPitch?: number;
}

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
export const mapGenericLayerToLayerProps = (layer: GenericLayerConfig): LayerProps => {
  const { id, type, source, configuration } = layer;
  const config = configuration as Record<string, unknown>;

  const commonProps = {
    id,
    type: type as LayerProps['type'],
    ...config,
  };

  // Layers that do not have a 'source' property
  const layersWithoutSource = ['background', 'custom'];

  if (layersWithoutSource.includes(type)) {
    // Destructure to omit the 'source' property if it exists in config
    const { source: omittedSource, ...restConfig } = config;
    return {
      ...commonProps,
      ...restConfig,
    } as LayerProps;
  }

  // For layers that require a source, ensure it's included
  return {
    ...commonProps,
    source,
  } as LayerProps;
};

function MapView({ sources, layers, initialViewState, mapStyle, style, maxPitch }: MapViewProps) {
  return (
    <Map initialViewState={initialViewState} style={style} mapStyle={mapStyle} maxPitch={maxPitch}>
      {sources.map((source) => (
        // eslint-disable-next-line react/jsx-props-no-spreading
        <Source key={source.id} {...mapGenericSourceToSourceProps(source)} />
      ))}
      {layers.map((layer) => (
        // eslint-disable-next-line react/jsx-props-no-spreading
        <Layer key={layer.id} {...mapGenericLayerToLayerProps(layer)} />
      ))}
      <NavigationControl visualizePitch showCompass showZoom />
    </Map>
  );
}

MapView.defaultProps = {
  maxPitch: undefined,
};

export default MapView;
