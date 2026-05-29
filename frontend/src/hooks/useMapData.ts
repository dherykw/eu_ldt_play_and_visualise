// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapBatchData,
  MapDataResponse,
  MapError,
  MapSource,
  UseSourcesDataHookResult,
} from '../components/Maps/maps.interfaces';
import { CustomError, IApiService } from '../services/api';
import { SseResourceManager } from '../services/api/sseResourceManager';
import { LayerBids, useSseResources } from './useSseResources';

const useMapData = (
  apiService: IApiService,
  map_id: string,
  additionalLayerIds: string[] = [],
  bids?: LayerBids,
): UseSourcesDataHookResult => {
  const [layerIds, setLayerIds] = useState<string[]>([]);
  const [metadataError, setMetadataError] = useState<MapError | null>(null);
  const [isMetadataLoading, setIsMetadataLoading] = useState<boolean>(true);

  const sseManagerRef = useRef<SseResourceManager | undefined>(undefined);
  sseManagerRef.current ??= new SseResourceManager(apiService);
  const sseManager = sseManagerRef.current;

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
        if (controller.signal.aborted || (error as Error).name === 'AbortError') {
          return;
        }

        let customError: CustomError;
        if (error instanceof CustomError) {
          customError = error;
        } else {
          customError = new CustomError('Failed to fetch map metadata', 'UNKNOWN_ERROR');
        }
        const generatedError: MapError = {
          id: map_id,
          type: 'map',
          error: customError,
        };
        setMetadataError(generatedError);
      } finally {
        if (!controller.signal.aborted) {
          setIsMetadataLoading(false);
        }
      }
    };

    fetchMapMetadata();

    return () => {
      controller.abort();
      sseManager.abort();
    };
  }, [apiService, map_id, sseManager]);

  const allLayerIds = useMemo(() => {
    const combined = [...layerIds, ...additionalLayerIds];
    return Array.from(new Set(combined));
  }, [layerIds, additionalLayerIds]);

  const sseResult = useSseResources(sseManager, allLayerIds, bids);
  const { resources, errors: resourceErrors } = sseResult;
  const areResourcesLoading = sseResult.isLoading;

  const mapSources = useMemo((): MapSource[] => {
    const transformResourceToSource = (resource: {
      id: string;
      data: unknown;
      attribution?: string;
    }): MapSource[] => {
      const baseSource: MapSource = {
        id: resource.id,
        type: 'geojson',
        data: resource.data,
        attribution: resource.attribution ?? '',
      };
      if (bids && resource.id in bids) {
        const sourceWithBid: MapSource = {
          id: `${resource.id}::${bids[resource.id]}`,
          type: 'geojson',
          data: resource.data,
          attribution: resource.attribution ?? '',
        };
        return [baseSource, sourceWithBid];
      }
      return [baseSource];
    };
    const sources = resources.flatMap(transformResourceToSource);
    return sources;
  }, [resources, bids]);

  const mapErrors = useMemo((): MapError[] => {
    const allErrors = [...resourceErrors];
    if (metadataError) {
      allErrors.unshift(metadataError);
    }
    return allErrors;
  }, [metadataError, resourceErrors]);

  const batchData = useMemo((): MapBatchData[] => {
    return resources
      .filter((resource) => resource.batch != null)
      .map((resource) => ({
        id: resource.id,
        batch: resource.batch!,
      }));
  }, [resources]);

  const isLoadingMapData = isMetadataLoading || areResourcesLoading;

  return useMemo(
    () => ({ mapSources, isLoadingMapData, mapErrors, batchData }),
    [mapSources, isLoadingMapData, mapErrors, batchData],
  );
};

export default useMapData;
