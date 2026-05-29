// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect, useRef, useState } from 'react';
import { LayerConfig, MapSource } from '../components/Maps/maps.interfaces';
import { deepEqual } from '../utils/deepEqual';
import { getProcessedMapSource } from '../utils/mapUtils';
import { LayerBids } from './useSseResources';

const useProcessedMapSources = (
  combinedSources: MapSource[],
  layers: LayerConfig[],
  bids?: LayerBids,
) => {
  const [processedSources, setProcessedSources] = useState<MapSource[]>([]);
  const prevCombinedSourcesRef = useRef<MapSource[] | null>(null);
  const prevLayersRef = useRef<LayerConfig[] | null>(null);
  const prevBidsRef = useRef<LayerBids | undefined>(undefined);

  useEffect(() => {
    if (prevCombinedSourcesRef.current === null) {
      prevCombinedSourcesRef.current = combinedSources;
      prevBidsRef.current = bids;
      return;
    }

    const sourcesChanged = !deepEqual(prevCombinedSourcesRef.current, combinedSources);
    const bidsChanged = !deepEqual(prevBidsRef.current, bids);

    if (sourcesChanged || bidsChanged) {
      const processed = combinedSources.map((source) => getProcessedMapSource(source, layers));
      setProcessedSources(processed);
    }

    prevCombinedSourcesRef.current = combinedSources;
    prevBidsRef.current = bids;
  }, [combinedSources, layers, bids]);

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
      const processed = combinedSources.map((source) => getProcessedMapSource(source, layers));
      setProcessedSources(processed);
    }

    prevLayersRef.current = layers;
  }, [layers, combinedSources, bids]);

  return processedSources;
};

export default useProcessedMapSources;
