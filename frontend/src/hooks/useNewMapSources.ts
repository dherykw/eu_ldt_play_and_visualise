// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect } from 'react';
import { IApiService, CustomError } from '../services/api/IApiService';
import { MapSource, MapError, LayerConfig } from '../components/Maps/maps.interfaces';
import fetchMissingSources from '../utils/fetchMissingSourcesSSE';

interface UseNewMapSourcesProps {
  apiService: IApiService;
  layers: LayerConfig[];
  mapSources: MapSource[];
  allMapSources: MapSource[];
  isLoadingMapData: boolean;
  setAllMapSources: React.Dispatch<React.SetStateAction<MapSource[]>>;
  setNewSourceErrors: React.Dispatch<React.SetStateAction<MapError[]>>;
}

const updateAllMapSources = (
  fetchedSources: MapSource[],
  setAllMapSources: React.Dispatch<React.SetStateAction<MapSource[]>>,
) => {
  setAllMapSources((prevSources) => {
    const sourcesMap = new Map<string, MapSource>(prevSources.map((source) => [source.id, source]));
    fetchedSources.forEach((source) => sourcesMap.set(source.id, source));
    return Array.from(sourcesMap.values());
  });
};

const handleFetchSources = async (
  apiService: IApiService,
  missingSourceIds: string[],
  existingSourceIds: Set<string>,
  setNewSourceErrors: React.Dispatch<React.SetStateAction<MapError[]>>,
  setAllMapSources: React.Dispatch<React.SetStateAction<MapSource[]>>,
) => {
  try {
    const { fetchedSources, errors } = await fetchMissingSources(
      apiService,
      missingSourceIds,
      existingSourceIds,
    );

    if (errors.length > 0) {
      setNewSourceErrors(errors);
    }

    if (fetchedSources.length > 0) {
      updateAllMapSources(fetchedSources, setAllMapSources);
    }
  } catch (error: unknown) {
    setNewSourceErrors([
      {
        id: `fetch-error-${Date.now()}`,
        type: 'map',
        error:
          error instanceof Error
            ? new CustomError(error.message, 'FETCH_ERROR')
            : new CustomError('Unknown error during fetch', 'UNKNOWN_FETCH_ERROR'),
      },
    ]);
  }
};

const useNewMapSources = ({
  apiService,
  layers,
  mapSources,
  allMapSources,
  isLoadingMapData,
  setAllMapSources,
  setNewSourceErrors,
}: UseNewMapSourcesProps) => {
  useEffect(() => {
    if (isLoadingMapData) {
      return;
    }

    const requiredSourceIds = new Set<string>();
    layers.forEach((layer) => {
      if (layer.id) {
        requiredSourceIds.add(layer.id);
      }
    });

    const existingSourceIds = new Set<string>();
    mapSources.forEach((source) => existingSourceIds.add(source.id));
    allMapSources.forEach((source) => existingSourceIds.add(source.id));

    const missingSourceIds = Array.from(requiredSourceIds).filter(
      (sourceId) => !existingSourceIds.has(sourceId),
    );

    if (missingSourceIds.length > 0) {
      setNewSourceErrors([]);

      handleFetchSources(
        apiService,
        missingSourceIds,
        existingSourceIds,
        setNewSourceErrors,
        setAllMapSources,
      );
    }
  }, [
    layers,
    mapSources,
    isLoadingMapData,
    allMapSources,
    apiService,
    setAllMapSources,
    setNewSourceErrors,
  ]);
};

export default useNewMapSources;
