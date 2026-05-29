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
import {
  getFeatureColor,
  LAYER_TYPES_WITH_TEXT_FIELD,
  mapLayerConfigToLayerProps as sharedMapLayerConfigToLayerProps,
  getSourceKey,
} from '@ldt-pv/shared';
import {
  LayerConfig,
  LayerWithBefore,
  MapSource,
  MapStyleInfo,
} from '../components/Maps/maps.interfaces';
import { LayerBid } from '../hooks/useSseResources';
import { LayerFormData, MapLayer, MapsFormData } from '../models/maps.model';
import { withBeforeKeysFromOrder } from './layerOrder';

export const removeAuxiliaryColorFields = <T extends Record<string, unknown>>(config: T): T => {
  return Object.fromEntries(
    Object.entries(config).filter(([key]) => !key.startsWith('color_')),
  ) as T;
};

export const mapLayerConfigToLayerProps = (layer: LayerConfig, bid?: LayerBid): LayerProps => {
  const layersWithoutSource = ['background', 'custom'];
  const { configuration, rhfId, id } = layer;

  if (layersWithoutSource.includes(configuration.type)) {
    return {
      id: rhfId,
      type: configuration.type,
    } as LayerProps;
  }

  const inputLayer = {
    id: layer.id,
    configuration: {
      ...layer.configuration,
      key: layer.configuration.key,
    },
  };

  if (bid?.layerId === layer.id) {
    (inputLayer.configuration as { batchExecutionId?: string }).batchExecutionId = bid.executionId;
  }

  const sourceKey = getSourceKey(inputLayer);

  const { layer: layerData, beforeId } = sharedMapLayerConfigToLayerProps(inputLayer, sourceKey);

  if (!layerData.id) {
    return {
      id: rhfId,
      type: configuration.type,
      source: id,
    } as LayerProps;
  }

  const result: LayerProps = {
    ...layerData,
  } as LayerProps;

  if (beforeId !== undefined) {
    result.beforeId = beforeId;
  }

  return result;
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

export const getProcessedMapSource = (
  mapSource: MapSource,
  layers: LayerConfig[],
  bid?: LayerBid,
): MapSource => {
  if (!mapSource.data || typeof mapSource.data !== 'object' || !('features' in mapSource.data)) {
    return mapSource;
  }

  const featureCollection = mapSource.data as GeoJSON.FeatureCollection;

  const applicableLayers = layers.filter((layer) => {
    const configuration = {
      ...layer.configuration,
      key: layer.configuration.key,
    };
    if (bid?.layerId === layer.id) {
      (configuration as { batchExecutionId?: string }).batchExecutionId = bid.executionId;
    }
    const inputLayer = { id: layer.id, configuration };
    const layerSourceKey = getSourceKey(inputLayer);
    const matches = layerSourceKey === mapSource.id;
    return matches;
  });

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
