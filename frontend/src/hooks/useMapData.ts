// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useMemo } from 'react';
import { IApiService, CustomError } from '../services/api';
import fetchMissingSources from '../utils/fetchMissingSourcesSSE';
import {
  MapDataResponse,
  MapSource,
  MapError,
  UseSourcesDataHookResult,
} from '../components/Maps/maps.interfaces';

interface RejectedSourceResult {
  status: 'rejected';
  reason: MapError;
}

function isRejectedSourceResult(
  source: MapSource | RejectedSourceResult,
): source is RejectedSourceResult {
  return (source as RejectedSourceResult).status === 'rejected';
}

const useMapData = (apiService: IApiService, map_id: string): UseSourcesDataHookResult => {
  const [mapSources, setMapSources] = useState<MapSource[]>([]);
  const [isLoadingMapData, setIsLoadingMapData] = useState<boolean>(true);
  const [mapErrors, setMapErrors] = useState<MapError[]>([]);
  useEffect(() => {
    if (!map_id) {
      setIsLoadingMapData(false);
      setMapSources([]);
      setMapErrors([]);
      return;
    }

    const fetchMapData = async () => {
      setIsLoadingMapData(true);
      setMapErrors([]);
      const fetchedMapData: MapSource[] = [];
      const currentErrors: MapError[] = [];

      try {
        const mapDataResponse = await apiService.request<MapDataResponse>(`maps/${map_id}`, 'GET');
        const layersToFetch = mapDataResponse.layers || [];
        const uniqueLayerIdsToFetch = Array.from(new Set(layersToFetch.map((layer) => layer.id)));
        const existingSourceIds = new Set<string>();

        const { fetchedSources, errors } = await fetchMissingSources(
          apiService,
          uniqueLayerIdsToFetch,
          existingSourceIds,
        );

        const fetchedSourceMap = new Map<string, MapSource>();
        const rejectedSourceReasons: MapError[] = [];

        fetchedSources.forEach((source) => {
          if (isRejectedSourceResult(source)) {
            rejectedSourceReasons.push(source.reason);
          } else {
            fetchedSourceMap.set(source.id, source);
          }
        });

        fetchedSourceMap.forEach((source) => {
          fetchedMapData.push(source);
        });

        currentErrors.push(...errors, ...rejectedSourceReasons);
      } catch (error: unknown) {
        // eslint-disable-next-line prettier/prettier
        const customError = error instanceof CustomError ? error : new CustomError('Unknown error', 'UNKNOWN_ERROR');
        currentErrors.push({
          id: map_id,
          type: 'map',
          error: customError,
        });
      } finally {
        setMapSources(fetchedMapData);
        setMapErrors(currentErrors);
        setIsLoadingMapData(false);
      }
    };

    fetchMapData();
  }, [apiService, map_id]);

  return useMemo(
    () => ({ mapSources, isLoadingMapData, mapErrors }),
    [mapSources, isLoadingMapData, mapErrors],
  );
};

export default useMapData;
