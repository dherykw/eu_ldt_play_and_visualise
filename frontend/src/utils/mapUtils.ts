// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { LayerProps, StyleSpecification } from 'react-map-gl/maplibre';
import { UseFormGetValues, UseFormSetValue, UseFieldArrayReturn } from 'react-hook-form';
import { arrayMove } from '@dnd-kit/sortable';
import { ExpressionSpecification } from 'maplibre-gl';
import {
  LayerConfig,
  LayerWithBefore,
  MapSource,
  MapStyleInfo,
} from '../components/Maps/maps.interfaces';
import { LayerFormData, MapLayer, MapsFormData } from '../models/maps.model';
import { withBeforeKeysFromOrder } from './layerOrder';
import { getFeatureColor } from './getFeatureColor';

export const removeAuxiliaryColorFields = <T extends Record<string, unknown>>(config: T): T => {
  return Object.fromEntries(
    Object.entries(config).filter(([key]) => !key.startsWith('color_')),
  ) as T;
};

export const LAYER_TYPES = ['fill', 'line', 'circle', 'symbol', 'fill-extrusion']; // 'raster', 'background'];
export const LAYER_TYPES_WITH_TEXT_FIELD = ['symbol', 'fill-extrusion'];

const DEFAULT_OPACITY = 1;
const DEFAULT_LINE_WIDTH = 1;
const DEFAULT_CIRCLE_RADIUS = 5;

const getOpacity = (value: string | undefined): number => {
  if (value === undefined) {
    return DEFAULT_OPACITY;
  }
  const parsed = Number.parseFloat(value) / 100;
  if (!Number.isNaN(parsed)) {
    return Math.max(0, Math.min(DEFAULT_OPACITY, parsed));
  }
  return DEFAULT_OPACITY;
};

const getLayerVisibility = (visibility: string | undefined): 'visible' | 'none' => {
  const isVisible = visibility === 'true';
  return isVisible ? 'visible' : 'none';
};

const getBeforeId = (value: string | undefined | null): string | undefined => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  return value;
};

export type LengthUnit = 'M' | 'DM' | 'CM' | 'MM';

const conversionFactors: Record<LengthUnit, number> = {
  M: 1,
  DM: 10,
  CM: 100,
  MM: 1000,
};

export const mapFillLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.configuration.key,
    type: 'fill',
    source: layer.id,
    paint: {
      'fill-color': ['get', `pv-color-${layer.configuration.type}`],
      'fill-opacity': getOpacity(configuration.opacity),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapLineLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.configuration.key,
    type: 'line',
    source: layer.id,
    paint: {
      'line-color': ['get', `pv-color-${layer.configuration.type}`],
      'line-width': Number.isNaN(Number.parseFloat(configuration.width))
        ? DEFAULT_LINE_WIDTH
        : Number.parseFloat(configuration.width),
      'line-opacity': getOpacity(configuration.opacity),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
      'line-cap': (configuration.lineCap as 'butt' | 'round' | 'square') || 'butt',
      'line-join': (configuration.lineJoin as 'bevel' | 'round' | 'miter') || 'miter',
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapSymbolLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.configuration.key,
    type: 'symbol',
    source: layer.id,
    paint: {
      'text-opacity': getOpacity(configuration.opacity),
      'text-halo-color': '#FFFFFF',
      'text-halo-width': 1,
      'text-color': ['get', `pv-color-${layer.configuration.type}`],
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
      'text-size': 12,
      ...(configuration.mapFonts && { 'text-font': [configuration.mapFonts] }),
      'text-allow-overlap': false,
      'text-anchor': 'bottom',
      'text-offset': [0, -0.3],
      ...(configuration.propField && { 'text-field': ['get', configuration.propField] }),
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapFillExtrusionLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const unit = configuration.unit.toUpperCase() as LengthUnit;
  const divisor = conversionFactors[unit] || 1;
  let heightExpression;

  const heightAsNumber = Number.parseFloat(configuration.height);
  const isNumeric = !Number.isNaN(heightAsNumber);

  if (divisor === 1) {
    heightExpression = isNumeric ? heightAsNumber : ['get', configuration.height];
  } else {
    heightExpression = isNumeric
      ? heightAsNumber / divisor
      : ['/', ['get', configuration.height], divisor];
  }

  const result: LayerProps = {
    id: layer.configuration.key,
    type: 'fill-extrusion',
    source: layer.id,
    paint: {
      'fill-extrusion-opacity': getOpacity(configuration.opacity),
      'fill-extrusion-color': ['get', `pv-color-${layer.configuration.type}`],
      'fill-extrusion-height': heightExpression as ExpressionSpecification,
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

export const mapCircleLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.configuration.key,
    type: 'circle',
    source: layer.id,
    paint: {
      'circle-color': ['get', `pv-color-${layer.configuration.type}`],
      'circle-radius': [
        'interpolate',
        ['linear'],
        ['zoom'],
        0,
        1, // Smaller radius for zoom levels less than 3
        3,
        Number.isNaN(Number.parseFloat(configuration.radius))
          ? DEFAULT_CIRCLE_RADIUS
          : Number.parseFloat(configuration.radius),
      ],
      'circle-opacity': getOpacity(configuration.opacity),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };

  return result;
};

export const mapRasterLayerProps = (layer: LayerConfig): LayerProps => {
  const { configuration } = layer;
  const result: LayerProps = {
    id: layer.configuration.key,
    type: 'raster',
    source: layer.id,
    paint: {
      'raster-opacity': getOpacity(configuration.opacity),
    },
    layout: {
      visibility: getLayerVisibility(String(configuration.visibility)),
    },
    beforeId: getBeforeId(layer.configuration.beforeKey),
  };
  return result;
};

const layerMappers: { [key: string]: (layer: LayerConfig) => LayerProps } = {
  fill: mapFillLayerProps,
  line: mapLineLayerProps,
  symbol: mapSymbolLayerProps,
  circle: mapCircleLayerProps,
  raster: mapRasterLayerProps,
  'fill-extrusion': mapFillExtrusionLayerProps,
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

export const getMapLayerData = (layerData: LayerFormData): MapLayer => {
  let newConfiguration = { ...layerData.configuration };

  if (!LAYER_TYPES_WITH_TEXT_FIELD.includes(layerData.configuration.type)) {
    delete newConfiguration.propField;
    delete newConfiguration.mapFonts;
  }

  newConfiguration = removeAuxiliaryColorFields(newConfiguration);

  const newLayer: MapLayer = {
    id: layerData.id || '',
    configuration: {
      ...newConfiguration,
      key: `${layerData?.id}-${layerData.configuration.type}`,
      visibility: layerData.configuration.visibility ?? true,
    },
  };
  return newLayer;
};

export function computeTopToBottomOrder(ls: LayerWithBefore[]): string[] {
  const tops = ls.filter((l) => !l.beforeKey);
  const byBefore = new globalThis.Map<string, LayerWithBefore[]>();
  ls.forEach((l) => {
    if (l.beforeKey) {
      const arr = byBefore.get(l.beforeKey) ?? [];
      arr.push(l);
      byBefore.set(l.beforeKey, arr);
    }
  });

  const chains = tops.map((top) => {
    const chain: string[] = [top.id];
    let current = top.id;
    const seen = new Set<string>([current]);
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const nexts = byBefore.get(current) ?? [];
      const next = nexts.find((n) => !seen.has(n.id));
      if (!next) break;
      chain.push(next.id);
      seen.add(next.id);
      current = next.id;
    }
    return chain;
  });

  const inChains = new Set<string>(chains.flat());
  const orphans = ls.filter((l) => !inChains.has(l.id)).map((l) => l.id);
  return chains.flat().concat(orphans);
}

export const handleReorderLayers = (
  activeKey: string,
  overKey: string | undefined,
  layerFields: UseFieldArrayReturn<MapsFormData, 'layers', 'rhfId'>['fields'],
  getValues: UseFormGetValues<MapsFormData>,
  setValue: UseFormSetValue<MapsFormData>,
) => {
  if (!overKey || activeKey === overKey) return;

  const idxByKey = (key: string) =>
    // eslint-disable-next-line implicit-arrow-linebreak
    layerFields.findIndex((l) => {
      const confKey = l.configuration?.key as string | undefined;
      return confKey === key || l.rhfId === key || l.id === key;
    });

  const oldIndex = idxByKey(activeKey);
  const newIndex = idxByKey(overKey);
  if (oldIndex === -1 || newIndex === -1) return;

  const current = getValues('layers') ?? [];
  const reordered = arrayMove(current, oldIndex, newIndex);

  const normalized = withBeforeKeysFromOrder(reordered);
  setValue('layers', normalized, { shouldDirty: true });
};

export const getMapStyleInfo = (mapStyle: StyleSpecification): MapStyleInfo => {
  const fonts = new Set<string>();

  mapStyle.layers.forEach((layer) => {
    if ('layout' in layer && layer.layout && 'text-font' in layer.layout) {
      const textFont = layer.layout['text-font'];
      if (Array.isArray(textFont)) {
        textFont.forEach((font) => fonts.add(font as string));
      } else if (typeof textFont === 'string') {
        fonts.add(textFont);
      }
    }
  });

  return { fonts: Array.from(fonts) };
};

export const getProcessedMapSource = (mapSource: MapSource, layers: LayerConfig[]): MapSource => {
  if (!mapSource.data || typeof mapSource.data !== 'object' || !('features' in mapSource.data)) {
    return mapSource;
  }

  const featureCollection = mapSource.data as GeoJSON.FeatureCollection;

  const applicableLayers = layers.filter((layer) => layer.id === mapSource.id);
  if (applicableLayers.length === 0) {
    return mapSource;
  }

  const firstThree = featureCollection.features.slice(0, 3);
  const allUpdated = firstThree.every((feature) =>
    applicableLayers.every((layer) => {
      const propertyName = `pv-color-${layer.configuration.type}`;
      return (
        feature.properties?.[propertyName] ===
        getFeatureColor(layer.configuration.color, feature.properties ?? {})
      );
    }),
  );

  if (allUpdated && featureCollection.features.length > 0) {
    return mapSource;
  }

  const processedMapSource: MapSource = {
    ...mapSource,
    data: {
      ...featureCollection,
      features: featureCollection.features.map((feature) => {
        const updatedProperties = { ...feature.properties };

        applicableLayers.forEach((layer) => {
          updatedProperties[`pv-color-${layer.configuration.type}`] = getFeatureColor(
            layer.configuration.color,
            feature.properties ?? {},
          );
        });

        return { ...feature, properties: updatedProperties };
      }),
    },
  };

  return processedMapSource;
};
