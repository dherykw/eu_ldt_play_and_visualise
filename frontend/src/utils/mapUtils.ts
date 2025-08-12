import { LayerProps } from 'react-map-gl/maplibre';
import { LayerConfig } from '../components/Maps/maps.interfaces';

export const LAYER_TYPES = ['fill', 'line', 'symbol', 'circle']; // , 'raster', 'background'];

const DEFAULT_OPACITY = 1;
const DEFAULT_COLOR = '#000000';
const DEFAULT_LINE_WIDTH = 1;
const DEFAULT_CIRCLE_RADIUS = 5;

const getOpacity = (value: string | undefined): number => {
  if (value === undefined) {
    return DEFAULT_OPACITY;
  }
  const parsed = parseFloat(value) / 100;
  if (!Number.isNaN(parsed)) {
    return Math.max(0, Math.min(DEFAULT_OPACITY, parsed));
  }
  return DEFAULT_OPACITY;
};

const getLayerVisibility = (visibility: string | undefined): 'visible' | 'none' => {
  const isVisible = visibility === 'true';
  return isVisible ? 'visible' : 'none';
};

export const mapFillLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.rhfId,
    type: 'fill',
    source: layer.id,
    paint: {
      'fill-color': (configuration.color as string) || DEFAULT_COLOR,
      'fill-opacity': getOpacity(configuration.opacity),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
    },
  };
  return result;
};

export const mapLineLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.rhfId,
    type: 'line',
    source: layer.id,
    paint: {
      'line-color': (configuration.color as string) || DEFAULT_COLOR,
      'line-width': Number.isNaN(parseFloat(configuration.width as string))
        ? DEFAULT_LINE_WIDTH
        : parseFloat(configuration.width as string),
      'line-opacity': getOpacity(configuration.opacity),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
      'line-cap': (configuration.lineCap as 'butt' | 'round' | 'square') || 'butt',
      'line-join': (configuration.lineJoin as 'bevel' | 'round' | 'miter') || 'miter',
    },
  };
  return result;
};

export const mapSymbolLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.rhfId,
    type: 'symbol',
    source: layer.id,
    paint: {
      'icon-opacity': getOpacity(configuration.opacity),
      ...(configuration.textColor && { 'text-color': configuration.textColor as string }),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
      ...(configuration.iconImage && { 'icon-image': configuration.iconImage as string }),
      ...(configuration.textField && { 'text-field': configuration.textField as string }),
    },
  };
  return result;
};

export const mapCircleLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.rhfId,
    type: 'circle',
    source: layer.id,
    paint: {
      'circle-color': (configuration.color as string) || DEFAULT_COLOR,
      'circle-radius': Number.isNaN(parseFloat(configuration.radius as string))
        ? DEFAULT_CIRCLE_RADIUS
        : parseFloat(configuration.radius as string),
      'circle-opacity': getOpacity(configuration.opacity as string),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
    },
  };

  return result;
};

export const mapRasterLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.rhfId,
    type: 'raster',
    source: layer.id,
    paint: {
      'raster-opacity': getOpacity(configuration.opacity),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
    },
  };
  return result;
};

const layerMappers: { [key: string]: (layer: LayerConfig) => LayerProps } = {
  fill: mapFillLayerProps,
  line: mapLineLayerProps,
  symbol: mapSymbolLayerProps,
  circle: mapCircleLayerProps,
  raster: mapRasterLayerProps,
};

export const mapLayerConfigToLayerProps = (layer: LayerConfig): LayerProps => {
  const layersWithoutSource = ['background', 'custom'];
  const { configuration, rhfId, id } = layer;

  if (layersWithoutSource.includes(configuration.type)) {
    return {
      id: rhfId,
      type: configuration.type,
    } as LayerProps;
  }

  const mapper = layerMappers[configuration.type];
  if (mapper) {
    return mapper(layer);
  }

  // Handle unsupported or unknown layer types
  return {
    id: rhfId,
    type: configuration.type,
    source: id,
  } as LayerProps;
};

export default mapLayerConfigToLayerProps;
