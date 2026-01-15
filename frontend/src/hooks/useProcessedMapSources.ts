// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect, useRef, useState } from 'react';
import { deepEqual } from '../utils/deepEqual';
import { getProcessedMapSource } from '../utils/mapUtils';
import { LayerConfig, MapSource } from '../components/Maps/maps.interfaces';

const useProcessedMapSources = (combinedSources: MapSource[], layers: LayerConfig[]) => {
  const [processedSources, setProcessedSources] = useState<MapSource[]>([]);
  const prevCombinedSourcesRef = useRef<MapSource[] | null>(null);
  const prevLayersRef = useRef<LayerConfig[] | null>(null);

  useEffect(() => {
    if (prevCombinedSourcesRef.current === null) {
      prevCombinedSourcesRef.current = combinedSources;
      return;
    }

    const sourcesChanged = !deepEqual(prevCombinedSourcesRef.current, combinedSources);

    if (sourcesChanged) {
      const finalSources = combinedSources.map((source) => getProcessedMapSource(source, layers));
      setProcessedSources(finalSources);
    }

    prevCombinedSourcesRef.current = combinedSources;
  }, [combinedSources, layers]);

  useEffect(() => {
    if (prevLayersRef.current === null) {
      prevLayersRef.current = layers;
      return;
    }

    const extractKeyAndColor = (layersArray: LayerConfig[]) =>
      layersArray.map((layer) => ({
        key: layer.configuration.key,
        color: layer.configuration.color,
      }));

    const prevKeyAndColor = extractKeyAndColor(prevLayersRef.current);
    const currentKeyAndColor = extractKeyAndColor(layers);

    const layersChanged = !deepEqual(prevKeyAndColor, currentKeyAndColor);

    if (layersChanged && combinedSources.length > 0) {
      const finalSources = combinedSources.map((source) => getProcessedMapSource(source, layers));
      setProcessedSources(finalSources);
    }

    prevLayersRef.current = layers;
  }, [layers, combinedSources]);

  return processedSources;
};

export default useProcessedMapSources;
