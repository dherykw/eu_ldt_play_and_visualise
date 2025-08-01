import { SourceProps, LayerProps } from 'react-map-gl/maplibre';
import { SourceConfig, LayerConfig } from '../components/Maps/maps.interfaces';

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
