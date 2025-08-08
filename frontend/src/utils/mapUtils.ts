import { LayerProps } from 'react-map-gl/maplibre';
import { LayerConfig } from '../components/Maps/maps.interfaces';

const mapGenericLayerToLayerProps = (layer: LayerConfig): LayerProps => {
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

export default mapGenericLayerToLayerProps;
