// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { MapLayersPlots } from '../types/map.types.js';

export const getFeatureColor = (hexColor: string): string => {
  const defaultResult = hexColor || '#000000';

  if (!hexColor || !hexColor.startsWith('#') || hexColor.length !== 9) {
    return defaultResult;
  }

  const colorPart = hexColor.substring(0, 7);

  return colorPart;
};

export const getProcessedMapSource = (
  sourceId: string,
  data: unknown,
  layers: MapLayersPlots[]
): unknown => {
  if (!data || typeof data !== 'object' || !('features' in data)) {
    return data;
  }

  const featureCollection = data as GeoJSON.FeatureCollection;

  const filteredLayers = layers.filter((layer) => layer.id === sourceId);

  if (filteredLayers.length === 0) {
    return data;
  }

  const firstThree = featureCollection.features.slice(0, 3);
  const allUpdated = firstThree.every((feature) =>
    filteredLayers.every((layer) => {
      const propertyName = `pv-color-${layer.configuration.type}`;
      return (
        feature.properties?.[propertyName] ===
        getFeatureColor(layer.configuration.color)
      );
    })
  );

  if (allUpdated && featureCollection.features.length > 0) {
    return data;
  }

  return {
    ...featureCollection,
    features: featureCollection.features.map((feature) => {
      const updatedProperties = { ...feature.properties };

      filteredLayers.forEach((layer) => {
        updatedProperties[`pv-color-${layer.configuration.type}`] =
          getFeatureColor(layer.configuration.color);
      });

      return { ...feature, properties: updatedProperties };
    }),
  };
};
