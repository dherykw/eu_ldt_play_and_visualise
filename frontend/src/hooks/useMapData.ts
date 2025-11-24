// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useMemo } from 'react';
import { IApiService, CustomError } from '../services/api';
import {
  MapDataResponse,
  MapSource,
  MapError,
  UseSourcesDataHookResult,
} from '../components/Maps/maps.interfaces';
import { useSseResources } from './useSseResources';

const useMapData = (apiService: IApiService, map_id: string): UseSourcesDataHookResult => {
  const [layerIds, setLayerIds] = useState<string[]>([]);
  const [metadataError, setMetadataError] = useState<MapError | null>(null);
  const [isMetadataLoading, setIsMetadataLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!map_id) {
      setIsMetadataLoading(false);
      setLayerIds([]);
      setMetadataError(null);
      return () => {};
    }

    const controller = new AbortController();
    const fetchMapMetadata = async () => {
      setIsMetadataLoading(true);
      setLayerIds([]);
      setMetadataError(null);
      try {
        const path = `maps/${map_id}`;
        const response = await apiService.request<MapDataResponse>(path, 'GET', {
          signal: controller.signal,
        });
        const layers = response.layers || [];
        const idsFromResponse = layers.map((layer) => layer.id);
        const uniqueLayerIds = Array.from(new Set(idsFromResponse));
        setLayerIds(uniqueLayerIds);
      } catch (error: unknown) {
        if ((error as Error).name === 'AbortError') {
          return;
        }
        let customError: CustomError;
        if (error instanceof CustomError) {
          customError = error;
        } else {
          const message = 'Failed to fetch map metadata';
          customError = new CustomError(message, 'UNKNOWN_ERROR');
        }
        const generatedError: MapError = {
          id: map_id,
          type: 'map',
          error: customError,
        };
        setMetadataError(generatedError);
      } finally {
        setIsMetadataLoading(false);
      }
    };

    fetchMapMetadata();
    return () => {
      controller.abort();
    };
  }, [apiService, map_id]);

  const sseResult = useSseResources(apiService, layerIds);
  const { resources, errors: resourceErrors } = sseResult;
  const areResourcesLoading = sseResult.isLoading;

  const mapSources = useMemo((): MapSource[] => {
    const transformResourceToSource = (resource: { id: string; data: unknown }): MapSource => ({
      id: resource.id,
      type: 'geojson',
      data: resource.data,
    });
    return resources.map(transformResourceToSource);
  }, [resources]);

  const mapErrors = useMemo((): MapError[] => {
    const allErrors = [...resourceErrors];
    if (metadataError) {
      allErrors.unshift(metadataError);
    }
    return allErrors;
  }, [metadataError, resourceErrors]);

  const isLoadingMapData = isMetadataLoading || areResourcesLoading;

  const result = useMemo(
    () => ({ mapSources, isLoadingMapData, mapErrors }),
    [mapSources, isLoadingMapData, mapErrors],
  );

  return result;
};

export default useMapData;
