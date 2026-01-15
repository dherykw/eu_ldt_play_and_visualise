// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { MapLayersPlots } from '../types/map.types.js';
import { getFeatureColorBackend } from './getFeatureColorBackend.js';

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
        getFeatureColorBackend(
          layer.configuration.color,
          feature.properties ?? {}
        )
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
          getFeatureColorBackend(
            layer.configuration.color,
            feature.properties ?? {}
          );
      });

      return { ...feature, properties: updatedProperties };
    }),
  };
};
